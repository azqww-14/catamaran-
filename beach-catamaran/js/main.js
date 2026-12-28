(() => {
  const $ = selector => document.querySelector(selector);
  const canvas = $('#gl');
  const loading = $('#loading');
  const fatal = $('#fatal');
  const menu = $('#menu');
  const hud = $('#hud');
  const pauseOverlay = $('#pause');
  const touchControls = $('#touch-controls');
  const objective = $('#objective');
  const toastElement = $('#toast');
  const DEG = Math.PI / 180;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const format = (value, digits = 1) => value.toFixed(digits).replace('.', ',');

  function showFatal(message) {
    loading.hidden = true;
    fatal.hidden = false;
    fatal.textContent = message;
  }

  if (!globalThis.THREE || !globalThis.BeachCatamaran) {
    showFatal('Three.js n’a pas pu être chargé. Vérifie ta connexion Internet puis recharge la page.');
    return;
  }

  const { SailingPhysics, Ocean, Catamaran, Soundscape, sampleWave } = globalThis.BeachCatamaran;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    showFatal('WebGL2 ou WebGL n’est pas disponible dans ce navigateur. Essaie un navigateur moderne avec l’accélération matérielle activée.');
    return;
  }
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.setSize(globalThis.innerWidth, globalThis.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8bc9d5);
  scene.fog = new THREE.Fog(0x8bc9d5, 190, 1750);
  const camera = new THREE.PerspectiveCamera(62, globalThis.innerWidth / globalThis.innerHeight, 0.08, 5000);
  const hemisphere = new THREE.HemisphereLight(0xc4e6ef, 0x25434a, 1.25);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffe0a3, 1.65);
  sun.position.set(-280, 420, -180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 900;
  scene.add(sun);
  scene.add(sun.target);

  const ocean = new Ocean(scene);
  const boat = new Catamaran(scene);
  const sound = new Soundscape();
  const physics = new SailingPhysics();
  const palettes = {
    mediterranee: { deep: 0x07517a, shallow: 0x20c7bd, sky: 0x8bc9d5, sand: 0xe6d29c, vegetation: 0x6b8c58, fog: 0x8bc9d5 },
    bretagne: { deep: 0x174f5c, shallow: 0x4b9f91, sky: 0x9bbdc2, sand: 0xc7b58d, vegetation: 0x4f7355, fog: 0x9bbdc2 },
    atlantique: { deep: 0x123e59, shallow: 0x387f89, sky: 0x91aeb9, sand: 0xc9b98f, vegetation: 0x55745a, fog: 0x91aeb9 },
    corse: { deep: 0x075b78, shallow: 0x27c5b5, sky: 0x91d2d7, sand: 0xe7d6a9, vegetation: 0x66845a, fog: 0x91d2d7 },
    vendee: { deep: 0x175767, shallow: 0x55a99b, sky: 0xa4c4c5, sand: 0xe0cda1, vegetation: 0x738c62, fog: 0xa4c4c5 },
    landes: { deep: 0x164e68, shallow: 0x4b9f9b, sky: 0x9fc4cb, sand: 0xe2c99a, vegetation: 0x66815a, fog: 0x9fc4cb }
  };
  const modeLabels = { free: 'Navigation libre', training: 'École de voile', course: 'Parcours de bouées', speed: 'Défi de vitesse' };
  const cameraModes = [
    { name: 'à bord', offset: [0, 1.55, 0.25] },
    { name: 'cockpit', offset: [0, 1.28, 1.62] },
    { name: 'arrière', offset: [0, 4.2, 10.5] },
    { name: 'latérale', offset: [8.5, 3.4, 0] },
    { name: 'libre', offset: [10, 7, 12] }
  ];
  const config = { environment: 'mediterranee', mode: 'free', windKnots: 14, windFrom: 310 * DEG, waveHeight: 0.8 };
  const keys = Object.create(null);
  const touch = Object.create(null);
  let environmentGroup = null;
  let buoys = [];
  let running = false;
  let paused = false;
  let finished = false;
  let cameraIndex = 0;
  let lookYaw = 0;
  let lookPitch = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let trainingTime = 0;
  let timeLeft = 60;
  let courseIndex = 0;
  let toastTimer = null;
  let telemetry = physics.telemetry();

  function seededRandom(seed) {
    let value = seed;
    return () => {
      value = (value * 16807) % 2147483647;
      return (value - 1) / 2147483646;
    };
  }

  function clearEnvironment() {
    if (!environmentGroup) return;
    scene.remove(environmentGroup);
    environmentGroup.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material.dispose());
      }
    });
    environmentGroup = null;
  }

  function buildEnvironment(key) {
    clearEnvironment();
    const palette = palettes[key] || palettes.mediterranee;
    const random = seededRandom(41 + key.length * 97);
    environmentGroup = new THREE.Group();
    scene.add(environmentGroup);
    scene.background.set(palette.sky);
    scene.fog.color.set(palette.fog);
    const sandMaterial = new THREE.MeshStandardMaterial({ color: palette.sand, roughness: 0.96 });
    const wetSandMaterial = new THREE.MeshStandardMaterial({ color: 0xb7a47e, roughness: 0.72 });
    const rockMaterial = new THREE.MeshStandardMaterial({ color: key === 'corse' ? 0x8b6652 : 0x77776b, roughness: 0.94 });
    const vegetationMaterial = new THREE.MeshStandardMaterial({ color: palette.vegetation, roughness: 0.9 });
    const sand = new THREE.Mesh(new THREE.BoxGeometry(1800, 0.5, 230), sandMaterial);
    sand.position.set(0, 0.05, 265);
    sand.receiveShadow = true;
    environmentGroup.add(sand);
    const wetSand = new THREE.Mesh(new THREE.BoxGeometry(1800, 0.08, 18), wetSandMaterial);
    wetSand.position.set(0, 0.34, 151);
    environmentGroup.add(wetSand);
    for (let index = 0; index < 34; index += 1) {
      const x = (random() - 0.5) * 1500;
      const z = 205 + random() * 145;
      const scale = 3 + random() * 10;
      const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), sandMaterial);
      dune.position.set(x, 0.25, z);
      dune.scale.set(scale * 1.8, scale * 0.32, scale);
      dune.receiveShadow = true;
      environmentGroup.add(dune);
    }
    for (let index = 0; index < 28; index += 1) {
      const x = (random() - 0.5) * 1450;
      const z = 145 + random() * 65;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + random() * 2.8, 0), rockMaterial);
      rock.position.set(x, 0.5, z);
      rock.scale.y = 0.55 + random() * 0.7;
      rock.rotation.set(random(), random(), random());
      rock.castShadow = true;
      environmentGroup.add(rock);
    }
    for (let index = 0; index < 42; index += 1) {
      const x = (random() - 0.5) * 1400;
      const z = 245 + random() * 125;
      const height = 2 + random() * 5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, height, 6), rockMaterial);
      trunk.position.set(x, height * 0.5 + 0.3, z);
      environmentGroup.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.3 + random() * 1.8, 8, 6), vegetationMaterial);
      crown.position.set(x, height + 0.4, z);
      crown.scale.y = 0.8 + random() * 0.8;
      crown.castShadow = true;
      environmentGroup.add(crown);
    }
    const club = new THREE.Group();
    const wall = new THREE.MeshStandardMaterial({ color: 0xf0e4c9, roughness: 0.85 });
    const roof = new THREE.MeshStandardMaterial({ color: 0xb86c4d, roughness: 0.8 });
    const building = new THREE.Mesh(new THREE.BoxGeometry(18, 6, 11), wall);
    building.position.y = 3;
    building.castShadow = true;
    club.add(building);
    const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(13, 4, 4), roof);
    roofMesh.position.y = 8;
    roofMesh.rotation.y = Math.PI / 4;
    club.add(roofMesh);
    club.position.set(210, 0.3, 225);
    environmentGroup.add(club);
    if (key === 'atlantique' || key === 'bretagne') {
      const breakwaterMaterial = new THREE.MeshStandardMaterial({ color: 0x77766b, roughness: 0.95 });
      for (let index = 0; index < 14; index += 1) {
        const block = new THREE.Mesh(new THREE.BoxGeometry(18, 3, 7), breakwaterMaterial);
        block.position.set(-260 + index * 17, 0.8, 105 + Math.sin(index * 0.4) * 8);
        block.rotation.y = 0.12;
        environmentGroup.add(block);
      }
    }
    for (let index = 0; index < 14; index += 1) {
      const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0xe7f0ed, transparent: true, opacity: 0.32, depthWrite: false });
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(18 + random() * 22, 10, 6), cloudMaterial);
      cloud.position.set((random() - 0.5) * 1500, 130 + random() * 100, -300 - random() * 900);
      cloud.scale.y = 0.28;
      environmentGroup.add(cloud);
    }
    ocean.update(elapsed, config, palette);
  }

  function makeBuoys() {
    for (const buoy of buoys) scene.remove(buoy.group);
    buoys = [];
    const positions = [
      [-55, -35], [70, -135], [175, -35], [85, 75], [-65, 65]
    ];
    positions.forEach(([x, z], index) => {
      const group = new THREE.Group();
      const color = index % 2 ? 0xffc64f : 0xf27a45;
      const float = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.0, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
      float.position.y = 0.45;
      group.add(float);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0xf4f1dc }));
      pole.position.y = 1.9;
      group.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      flag.position.set(0.55, 2.85, 0);
      group.add(flag);
      group.position.set(x, 0, z);
      scene.add(group);
      buoys.push({ group, x, z, index, passed: false });
    });
    buoys.forEach(buoy => { buoy.group.visible = config.mode === 'course'; });
  }

  const wakeCount = 120;
  const wakePositions = new Float32Array(wakeCount * 3);
  const wakeLife = new Float32Array(wakeCount);
  const wakeGeometry = new THREE.BufferGeometry();
  wakeGeometry.setAttribute('position', new THREE.BufferAttribute(wakePositions, 3));
  const wake = new THREE.Points(wakeGeometry, new THREE.PointsMaterial({ color: 0xd7f3ed, size: 0.42, transparent: true, opacity: 0.48, depthWrite: false }));
  wake.frustumCulled = false;
  scene.add(wake);

  function updateWake(dt, state) {
    const heading = state.heading * DEG;
    for (let index = 0; index < wakeCount; index += 1) {
      wakeLife[index] -= dt;
      if (wakeLife[index] <= 0) {
        if (state.speedKnots > 1.2 && Math.random() < dt * 18) {
          const side = Math.random() > 0.5 ? 1 : -1;
          wakePositions[index * 3] = state.x - Math.sin(heading) * (2.2 + Math.random() * 2) + Math.cos(heading) * side * 1.25;
          wakePositions[index * 3 + 1] = state.y + 0.12;
          wakePositions[index * 3 + 2] = state.z + Math.cos(heading) * (2.2 + Math.random() * 2) + Math.sin(heading) * side * 1.25;
          wakeLife[index] = 1.5 + Math.random() * 2;
        } else {
          wakePositions[index * 3 + 1] = -100;
        }
      } else {
        wakePositions[index * 3 + 1] += dt * 0.08;
      }
    }
    wakeGeometry.attributes.position.needsUpdate = true;
  }

  function readConfig() {
    config.environment = $('#environment').value;
    config.mode = $('#mode').value;
    config.windKnots = Number($('#wind').value);
    config.windFrom = Number($('#wind-direction').value) * DEG;
    config.waveHeight = Number($('#waves').value) / 10;
  }

  function updateRangeLabels() {
    $('#wind-value').textContent = `${$('#wind').value} kn`;
    $('#direction-value').textContent = `${$('#wind-direction').value}°`;
    $('#waves-value').textContent = `${format(Number($('#waves').value) / 10)} m`;
  }

  function toast(message) {
    toastElement.textContent = message;
    toastElement.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastElement.classList.remove('show'), 2600);
  }

  function setupMode() {
    elapsed = 0;
    trainingTime = 0;
    timeLeft = 60;
    courseIndex = 0;
    finished = false;
    buoys.forEach(buoy => {
      buoy.passed = false;
      buoy.group.visible = config.mode === 'course';
      buoy.group.scale.set(1, 1, 1);
    });
    objective.hidden = config.mode === 'free';
    if (config.mode === 'course') objective.textContent = 'Bouée 1 / 5';
    if (config.mode === 'training') objective.textContent = 'Tiens 4 à 8 nœuds pendant 20 s';
    if (config.mode === 'speed') objective.textContent = 'Atteins 12 nœuds avant la fin du chrono';
  }

  function startGame() {
    readConfig();
    physics.setConfig(config);
    physics.reset();
    buildEnvironment(config.environment);
    makeBuoys();
    setupMode();
    running = true;
    paused = false;
    menu.hidden = true;
    hud.hidden = false;
    pauseOverlay.hidden = true;
    touchControls.hidden = !globalThis.matchMedia('(pointer: coarse)').matches;
    lookYaw = 0;
    lookPitch = 0;
    cameraIndex = 0;
    updateCameraLabel();
    sound.start();
    toast(config.mode === 'free' ? 'Bonne navigation ! Le vent est de travers.' : modeLabels[config.mode]);
  }

  function showPause(title = 'Prise au vent', message = 'Reprends la barre quand tu es prêt.') {
    if (!running) return;
    paused = true;
    $('#pause-title').textContent = title;
    $('#pause-message').textContent = message;
    pauseOverlay.hidden = false;
  }

  function resumeGame() {
    if (!running) return;
    paused = false;
    pauseOverlay.hidden = true;
    sound.start();
  }

  function backToMenu() {
    running = false;
    paused = false;
    pauseOverlay.hidden = true;
    hud.hidden = true;
    touchControls.hidden = true;
    menu.hidden = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }

  function endGame(title, message) {
    if (finished) return;
    finished = true;
    showPause(title, message);
  }

  function updateCameraLabel() {
    $('#camera-button').textContent = `Caméra · ${cameraModes[cameraIndex].name}`;
  }

  function cycleCamera() {
    cameraIndex = (cameraIndex + 1) % cameraModes.length;
    lookYaw = 0;
    lookPitch = 0;
    updateCameraLabel();
  }

  function updateCamera() {
    boat.group.updateMatrixWorld(true);
    const mode = cameraModes[cameraIndex];
    const offset = new THREE.Vector3(...mode.offset).applyMatrix4(boat.group.matrixWorld);
    camera.position.copy(offset);
    if (cameraIndex < 2) {
      const look = new THREE.Quaternion().setFromEuler(new THREE.Euler(lookPitch, lookYaw, 0, 'YXZ'));
      camera.quaternion.copy(boat.group.quaternion).multiply(look);
    } else {
      const target = new THREE.Vector3(0, 2.1, 0).applyMatrix4(boat.group.matrixWorld);
      camera.lookAt(target);
    }
  }

  function readInput() {
    return {
      left: Boolean(keys.ArrowLeft || keys.KeyA || touch.left),
      right: Boolean(keys.ArrowRight || keys.KeyD || touch.right),
      trimIn: Boolean(keys.ArrowUp || keys.KeyW || touch['trim-in']),
      trimOut: Boolean(keys.ArrowDown || keys.KeyS || touch['trim-out']),
      brake: Boolean(keys.Space || touch.brake),
      hike: Boolean(keys.KeyH),
      crew: 2
    };
  }

  function constrainBoat(state) {
    if (state.z > 137) {
      physics.position.z = 137;
      physics.velocity.z *= -0.18;
      toast('La plage est tout près · redresse pour rester dans l’eau');
    }
    const distance = Math.hypot(physics.position.x, physics.position.z);
    if (distance > 1050) {
      const scale = 1050 / distance;
      physics.position.x *= scale;
      physics.position.z *= scale;
      physics.velocity.x *= 0.96;
      physics.velocity.z *= 0.96;
    }
  }

  function updateMode(dt, state) {
    if (finished) return;
    if (config.mode === 'training') {
      if (state.speedKnots >= 4 && state.speedKnots <= 8) trainingTime += dt;
      else trainingTime = Math.max(0, trainingTime - dt * 0.5);
      objective.textContent = `Tiens 4 à 8 nœuds · ${Math.min(20, trainingTime).toFixed(0)} / 20 s`;
      if (trainingTime >= 20) endGame('Brevet obtenu', 'Tu as tenu une allure stable pendant vingt secondes.');
    }
    if (config.mode === 'speed') {
      timeLeft = Math.max(0, timeLeft - dt);
      objective.textContent = `Objectif 12 nœuds · ${Math.ceil(timeLeft)} s`;
      if (state.speedKnots >= 12) endGame('Record de la baie', `Vitesse atteinte en ${Math.ceil(60 - timeLeft)} secondes.`);
      if (timeLeft <= 0) endGame('Temps écoulé', `Meilleure vitesse : ${format(state.speedKnots)} nœuds. Recommence pour battre ton record.`);
    }
    if (config.mode === 'course') {
      const buoy = buoys[courseIndex];
      if (buoy) {
        const distance = Math.hypot(state.x - buoy.x, state.z - buoy.z);
        if (distance < 12) {
          buoy.passed = true;
          buoy.group.visible = false;
          courseIndex += 1;
          if (courseIndex >= buoys.length) endGame('Parcours terminé', 'Les cinq bouées ont été validées dans l’ordre.');
          else objective.textContent = `Bouée ${courseIndex + 1} / 5`;
        } else {
          objective.textContent = `Bouée ${courseIndex + 1} / 5 · ${Math.round(distance)} m`;
        }
      }
    }
  }

  function updateHud(state) {
    $('#speed').textContent = format(state.speedKnots);
    $('#heading').textContent = `${String(Math.round(state.heading) % 360).padStart(3, '0')}°`;
    $('#true-wind').textContent = `${Math.round(state.trueWindKnots)} kn`;
    $('#apparent-wind').textContent = `${Math.round(state.apparentWindKnots)} kn`;
    $('#heel').textContent = `${Math.round(state.heel)}°`;
    $('#trim').textContent = `${Math.round(state.trim * 100)}%`;
    $('#state').textContent = state.status;
    $('#sail-state').textContent = state.trimError > 0.34 ? 'Réglage à reprendre' : 'Voiles border';
  }

  function toggleSound() {
    sound.setEnabled(!sound.enabled);
    $('#sound-button').textContent = `Son · ${sound.enabled ? 'on' : 'off'}`;
    $('#sound-button').setAttribute('aria-pressed', String(sound.enabled));
  }

  $('#wind').addEventListener('input', updateRangeLabels);
  $('#wind-direction').addEventListener('input', updateRangeLabels);
  $('#waves').addEventListener('input', updateRangeLabels);
  $('#start').addEventListener('click', startGame);
  $('#how-to').addEventListener('click', () => {
    const help = $('#controls-help');
    help.hidden = !help.hidden;
  });
  $('#pause-button').addEventListener('click', () => showPause());
  $('#resume').addEventListener('click', resumeGame);
  $('#restart').addEventListener('click', startGame);
  $('#back-to-menu').addEventListener('click', backToMenu);
  $('#camera-button').addEventListener('click', cycleCamera);
  $('#sound-button').addEventListener('click', toggleSound);

  globalThis.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    keys[event.code] = true;
    if (event.code === 'Escape') {
      if (running && !finished) paused ? resumeGame() : showPause();
    }
    if (event.code === 'KeyC' && running) cycleCamera();
    if (event.code === 'KeyM') toggleSound();
    if (event.code === 'KeyR' && running) startGame();
  });
  globalThis.addEventListener('keyup', event => { keys[event.code] = false; });
  globalThis.addEventListener('blur', () => {
    Object.keys(keys).forEach(key => { keys[key] = false; });
    Object.keys(touch).forEach(key => { touch[key] = false; });
  });
  canvas.addEventListener('click', () => {
    if (running && !paused && cameraIndex < 2 && canvas.requestPointerLock) canvas.requestPointerLock();
  });
  document.addEventListener('mousemove', event => {
    if (document.pointerLockElement === canvas || (running && event.buttons === 1 && cameraIndex < 2)) {
      lookYaw -= event.movementX * 0.002;
      lookPitch = clamp(lookPitch - event.movementY * 0.002, -1.1, 1.1);
    }
  });
  document.querySelectorAll('[data-action]').forEach(button => {
    const action = button.dataset.action;
    const release = () => {
      touch[action] = false;
      button.classList.remove('down');
    };
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      touch[action] = true;
      button.classList.add('down');
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
  });
  globalThis.addEventListener('resize', () => {
    camera.aspect = globalThis.innerWidth / globalThis.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(globalThis.innerWidth, globalThis.innerHeight);
  });

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    const time = now * 0.001;
    if (running && !paused) {
      elapsed += dt;
      const gust = 1 + Math.sin(time * 0.63) * 0.08 + Math.sin(time * 1.71) * 0.035;
      physics.setConfig({ ...config, windKnots: config.windKnots * gust });
      const input = readInput();
      telemetry = physics.update(dt, input);
      constrainBoat(telemetry);
      telemetry = physics.telemetry();
      boat.update(telemetry, time, input);
      updateWake(dt, telemetry);
      updateMode(dt, telemetry);
      updateHud(telemetry);
      const flapping = telemetry.twa < 35 || telemetry.trimError > 0.48;
      sound.update(telemetry.speedKnots, telemetry.trueWindKnots, flapping);
    } else {
      boat.update(telemetry, time, readInput());
    }
    for (const buoy of buoys) {
      const wave = sampleWave(buoy.x, buoy.z, time, config.waveHeight);
      buoy.group.position.y = wave.height * 0.65;
      buoy.group.rotation.z = wave.gradientX * 0.35;
    }
    ocean.update(time, config, palettes[config.environment]);
    sun.target.position.copy(boat.group.position);
    sun.position.set(boat.group.position.x - 280, 420, boat.group.position.z - 180);
    updateCamera();
    renderer.render(scene, camera);
    loading.hidden = true;
  }

  updateRangeLabels();
  buildEnvironment(config.environment);
  makeBuoys();
  boat.update(telemetry, 0, readInput());
  updateCamera();
  requestAnimationFrame(animate);
})();
