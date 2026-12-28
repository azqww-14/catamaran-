(() => {
  const DEG = Math.PI / 180;

  function standardMaterial(color, roughness = 0.5, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function addLine(parent, points, color = 0x17272b, opacity = 1) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(point => new THREE.Vector3(...point)));
    const material = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
    const line = new THREE.Line(geometry, material);
    parent.add(line);
    return line;
  }

  function makeHullGeometry() {
    const sections = [
      { z: -2.85, width: 0.025, height: 0.04, center: 0.38 },
      { z: -2.35, width: 0.22, height: 0.19, center: 0.36 },
      { z: -1.45, width: 0.36, height: 0.32, center: 0.34 },
      { z: -0.25, width: 0.40, height: 0.36, center: 0.34 },
      { z: 1.25, width: 0.35, height: 0.31, center: 0.34 },
      { z: 2.45, width: 0.25, height: 0.23, center: 0.35 },
      { z: 2.65, width: 0.18, height: 0.17, center: 0.36 }
    ];
    const segments = 12;
    const positions = [];
    const indices = [];
    for (const section of sections) {
      for (let index = 0; index < segments; index += 1) {
        const angle = index / segments * Math.PI * 2;
        positions.push(
          Math.cos(angle) * section.width,
          section.center + Math.sin(angle) * section.height,
          section.z
        );
      }
    }
    for (let section = 0; section < sections.length - 1; section += 1) {
      for (let index = 0; index < segments; index += 1) {
        const next = (index + 1) % segments;
        const a = section * segments + index;
        const b = section * segments + next;
        const c = (section + 1) * segments + index;
        const d = (section + 1) * segments + next;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function makeSailGeometry(width, height, taper = 0.7, segmentsX = 12, segmentsY = 18) {
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let yIndex = 0; yIndex <= segmentsY; yIndex += 1) {
      const v = yIndex / segmentsY;
      const rowWidth = width * (1 - (1 - taper) * v);
      for (let xIndex = 0; xIndex <= segmentsX; xIndex += 1) {
        const u = xIndex / segmentsX;
        positions.push(u * rowWidth, v * height, 0);
        uvs.push(u, v);
      }
    }
    for (let yIndex = 0; yIndex < segmentsY; yIndex += 1) {
      for (let xIndex = 0; xIndex < segmentsX; xIndex += 1) {
        const a = yIndex * (segmentsX + 1) + xIndex;
        const b = a + 1;
        const c = a + segmentsX + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  class Sail {
    constructor(width, height, color, taper) {
      this.width = width;
      this.height = height;
      this.taper = taper;
      this.geometry = makeSailGeometry(width, height, taper);
      this.base = new Float32Array(this.geometry.attributes.position.array);
      this.material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.82,
        metalness: 0,
        side: THREE.DoubleSide
      });
      this.mesh = new THREE.Mesh(this.geometry, this.material);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = true;
      this.group = new THREE.Group();
      this.group.add(this.mesh);
      const seamMaterial = new THREE.LineBasicMaterial({ color: 0xc7c2ad, transparent: true, opacity: 0.55 });
      for (let index = 1; index < 6; index += 1) {
        const y = height * index / 6;
        const rowWidth = width * (1 - (1 - taper) * (y / height));
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0.03, y, 0.012),
          new THREE.Vector3(rowWidth - 0.03, y, 0.012)
        ]);
        this.group.add(new THREE.Line(geometry, seamMaterial));
      }
      for (let index = 1; index <= 3; index += 1) {
        const y = height * (0.18 + index * 0.17);
        const rowWidth = width * (1 - (1 - taper) * (y / height));
        const batten = addMesh(this.group, new THREE.BoxGeometry(rowWidth * 0.88, 0.025, 0.035), standardMaterial(0x454b48, 0.65), rowWidth * 0.46, y, 0.025);
        batten.castShadow = false;
      }
    }

    update(time, power, side) {
      const positions = this.geometry.attributes.position;
      for (let index = 0; index < positions.count; index += 1) {
        const offset = index * 3;
        const x = this.base[offset];
        const y = this.base[offset + 1];
        const rowWidth = this.width * (1 - (1 - this.taper) * (y / this.height));
        const across = rowWidth > 0.001 ? x / rowWidth : 0;
        const vertical = y / this.height;
        const camber = Math.sin(Math.PI * across) * Math.sin(Math.PI * vertical);
        const ripple = Math.sin(time * 5 + x * 3 + y * 1.7) * 0.018 * power;
        positions.array[offset + 2] = side * (camber * (0.07 + power * 0.34) + ripple);
      }
      positions.needsUpdate = true;
      this.geometry.computeVertexNormals();
    }
  }

  function makeCrew(side) {
    const group = new THREE.Group();
    const suit = standardMaterial(side < 0 ? 0x167f91 : 0x287b8c, 0.72);
    const skin = standardMaterial(0xc88e68, 0.85);
    const vest = standardMaterial(0xf29a3e, 0.62);
    addMesh(group, new THREE.CylinderGeometry(0.16, 0.20, 0.68, 10), suit, 0, 0.55, 0);
    addMesh(group, new THREE.BoxGeometry(0.38, 0.43, 0.25), vest, 0, 0.63, -0.02);
    addMesh(group, new THREE.SphereGeometry(0.14, 12, 8), skin, 0, 1.07, 0);
    addMesh(group, new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8), suit, -0.11, 0.05, 0);
    addMesh(group, new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8), suit, 0.11, 0.05, 0);
    const leftArm = addMesh(group, new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), suit, -0.25, 0.62, 0);
    leftArm.rotation.z = -0.65;
    const rightArm = addMesh(group, new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), suit, 0.25, 0.62, 0);
    rightArm.rotation.z = 0.65;
    group.userData.side = side;
    return group;
  }

  class Catamaran {
    constructor(scene) {
      this.group = new THREE.Group();
      this.group.rotation.order = 'YXZ';
      scene.add(this.group);
      const hullMaterial = standardMaterial(0xf0f4e9, 0.28, 0.08);
      const accentMaterial = standardMaterial(0x159ca7, 0.32, 0.12);
      const aluminum = standardMaterial(0xaab9b8, 0.28, 0.72);
      const darkMetal = standardMaterial(0x26383b, 0.38, 0.55);
      const ropeMaterial = new THREE.LineBasicMaterial({ color: 0x253b3d });
      const hullGeometry = makeHullGeometry();
      this.hulls = [];
      for (const side of [-1, 1]) {
        const hull = addMesh(this.group, hullGeometry, hullMaterial, side * 1.25, 0, 0);
        this.hulls.push(hull);
        addMesh(this.group, new THREE.BoxGeometry(0.035, 0.09, 3.9), accentMaterial, side * 1.63, 0.43, 0.05);
        addMesh(this.group, new THREE.BoxGeometry(0.52, 0.07, 1.25), darkMetal, side * 1.25, 0.70, 0.15);
        addMesh(this.group, new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), aluminum, side * 1.25, 0.82, -1.25);
        addMesh(this.group, new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), aluminum, side * 1.25, 0.82, 1.35);
      }
      for (const z of [-1.25, 1.35]) {
        addMesh(this.group, new THREE.BoxGeometry(2.95, 0.13, 0.17), aluminum, 0, 0.80, z);
        addMesh(this.group, new THREE.BoxGeometry(2.55, 0.055, 0.08), darkMetal, 0, 0.89, z);
      }
      const trampoline = addMesh(this.group, new THREE.PlaneGeometry(2.18, 2.30, 16, 16), new THREE.MeshStandardMaterial({ color: 0x173d4b, roughness: 0.92, side: THREE.DoubleSide }), 0, 0.82, 0.05);
      trampoline.geometry.rotateX(-Math.PI / 2);
      const gridPoints = [];
      for (let index = -5; index <= 5; index += 1) {
        const x = index * 0.20;
        gridPoints.push(new THREE.Vector3(x, 0.835, -1.08), new THREE.Vector3(x, 0.835, 1.18));
        const z = index * 0.22;
        gridPoints.push(new THREE.Vector3(-1.07, 0.835, z), new THREE.Vector3(1.07, 0.835, z));
      }
      const grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPoints), new THREE.LineBasicMaterial({ color: 0x71918e, transparent: true, opacity: 0.48 }));
      this.group.add(grid);

      addMesh(this.group, new THREE.CylinderGeometry(0.055, 0.075, 6.45, 12), aluminum, 0, 4.02, 0.25);
      addMesh(this.group, new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), darkMetal, 0, 0.86, 0.25);
      addMesh(this.group, new THREE.SphereGeometry(0.10, 10, 8), darkMetal, 0, 7.28, 0.25);
      this.boomPivot = new THREE.Group();
      this.boomPivot.position.set(0, 1.38, 0.25);
      this.group.add(this.boomPivot);
      const boom = addMesh(this.boomPivot, new THREE.CylinderGeometry(0.045, 0.055, 2.85, 10), aluminum, 0, 0, 1.40);
      boom.rotation.x = Math.PI / 2;

      this.mainSail = new Sail(2.72, 4.95, 0xf0e7cd, 0.72);
      this.mainSail.group.position.set(0, 1.43, 0.28);
      this.group.add(this.mainSail.group);
      this.jibSail = new Sail(2.12, 4.65, 0xf4eee0, 0.06);
      this.jibSail.group.position.set(0, 1.02, -2.40);
      this.group.add(this.jibSail.group);

      const mastTop = [0, 7.20, 0.25];
      addLine(this.group, [mastTop, [0, 0.82, -2.78]], 0x263b3e);
      addLine(this.group, [mastTop, [0, 0.82, 2.52]], 0x263b3e);
      for (const side of [-1, 1]) {
        addLine(this.group, [mastTop, [side * 1.25, 0.84, -1.25]], 0x263b3e);
        addLine(this.group, [mastTop, [side * 1.25, 0.84, 1.35]], 0x263b3e);
        addLine(this.group, [[side * 1.25, 0.88, -1.25], [side * 1.25, 0.88, 1.35]], 0x314b4d);
        addLine(this.group, [[side * 1.25, 0.88, 1.35], [side * 0.18, 1.42, 0.35]], 0x314b4d);
      }
      for (const point of [[0, 1.42, 0.35], [0, 1.42, 2.65], [-1.05, 0.91, 1.1], [1.05, 0.91, 1.1]]) {
        const block = addMesh(this.group, new THREE.TorusGeometry(0.085, 0.022, 6, 12), darkMetal, ...point);
        block.rotation.y = Math.PI / 2;
      }
      for (const side of [-1, 1]) {
        addMesh(this.group, new THREE.BoxGeometry(0.24, 0.055, 0.07), aluminum, side * 0.82, 0.91, 0.92);
        addLine(this.group, [[side * 0.82, 0.94, 0.92], [side * 0.18, 1.40, 0.35]], 0x9a5e3c);
      }

      this.rudders = [];
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 1.25, 0.42, 2.56);
        this.group.add(pivot);
        addMesh(pivot, new THREE.BoxGeometry(0.075, 0.92, 0.30), darkMetal, 0, -0.34, 0.10);
        addMesh(pivot, new THREE.CylinderGeometry(0.055, 0.055, 0.35, 8), aluminum, 0, 0.16, 0);
        this.rudders.push(pivot);
      }
      this.tiller = addMesh(this.group, new THREE.BoxGeometry(2.15, 0.065, 0.075), aluminum, 0, 1.02, 1.92);

      this.crew = [makeCrew(-1), makeCrew(1)];
      for (const person of this.crew) {
        person.position.set(person.userData.side * 0.62, 0.88, 0.28);
        this.group.add(person);
      }
      this.trapezeLines = [];
      for (const side of [-1, 1]) {
        const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const line = new THREE.Line(geometry, ropeMaterial);
        this.group.add(line);
        this.trapezeLines.push(line);
      }
      this.group.traverse(object => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
    }

    update(state, time, input = {}) {
      const heading = state.heading * DEG;
      this.group.position.set(state.x, state.y, state.z);
      this.group.rotation.y = -heading;
      this.group.rotation.x = state.pitch * DEG;
      this.group.rotation.z = state.roll * DEG + state.heel * DEG;
      const trimAngle = 0.08 + state.trim * 1.25;
      const side = state.heel >= 0 ? 1 : -1;
      this.mainSail.group.rotation.y = -Math.PI / 2 + trimAngle;
      this.mainSail.update(time, state.sailPower, side);
      this.boomPivot.rotation.y = trimAngle;
      const jibAngle = 0.10 + state.trim * 0.95;
      this.jibSail.group.rotation.y = -Math.PI / 2 + jibAngle;
      this.jibSail.update(time + 0.7, state.sailPower * 0.82, -side);
      for (const rudder of this.rudders) rudder.rotation.y = state.rudder * 0.55;
      this.tiller.rotation.y = state.rudder * 0.28;
      const hike = input.hike ? 1 : 0;
      for (const person of this.crew) {
        const crewSide = person.userData.side;
        const balance = state.heel * DEG * 0.75 + hike * crewSide * 0.18;
        person.position.x = crewSide * (0.62 + Math.abs(state.heel) * DEG * 0.45) - balance * 0.35;
        person.position.y = 0.88 + hike * 0.12;
        person.rotation.z = -balance;
        person.rotation.x = -state.pitch * DEG * 0.3;
      }
      for (let index = 0; index < this.trapezeLines.length; index += 1) {
        const side = index === 0 ? -1 : 1;
        const person = this.crew[index];
        const points = [
          new THREE.Vector3(side * 1.25, 0.92, -1.25),
          new THREE.Vector3(person.position.x + side * 0.22, person.position.y + 0.72, person.position.z)
        ];
        this.trapezeLines[index].geometry.setFromPoints(points);
      }
    }
  }

  globalThis.BeachCatamaran = globalThis.BeachCatamaran || {};
  globalThis.BeachCatamaran.Catamaran = Catamaran;
})();
