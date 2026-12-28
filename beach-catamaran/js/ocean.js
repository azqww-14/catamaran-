(() => {
  const vertexShader = `
    uniform float uTime;
    uniform float uWaveHeight;
    varying vec3 vWorldPosition;
    varying vec3 vNormal;
    varying float vHeight;

    vec3 wave(vec2 point, vec2 direction, float wavelength, float speed, float amplitude) {
      float frequency = 6.28318530718 / wavelength;
      float phase = frequency * dot(direction, point) + uTime * speed;
      vec2 gradient = direction * frequency * amplitude * cos(phase);
      return vec3(amplitude * sin(phase), gradient.x, gradient.y);
    }

    void main() {
      vec3 displaced = position;
      vec2 point = position.xz;
      vec3 sum = vec3(0.0);
      sum += wave(point, normalize(vec2(0.82, 0.57)), 42.0, 1.15, uWaveHeight * 0.52);
      sum += wave(point, normalize(vec2(-0.35, 0.94)), 23.0, 1.55, uWaveHeight * 0.27);
      sum += wave(point, normalize(vec2(0.96, -0.28)), 13.0, 2.10, uWaveHeight * 0.13);
      sum += wave(point, normalize(vec2(-0.72, -0.69)), 7.5, 2.80, uWaveHeight * 0.08);
      displaced.y += sum.x;
      vNormal = normalize(vec3(-sum.y, 1.0, -sum.z));
      vHeight = sum.x;
      vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const fragmentShader = `
    uniform vec3 uDeepColor;
    uniform vec3 uShallowColor;
    uniform vec3 uSkyColor;
    uniform vec3 uSunDirection;
    uniform float uWaveHeight;
    varying vec3 vWorldPosition;
    varying vec3 vNormal;
    varying float vHeight;

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
      vec3 sunDirection = normalize(uSunDirection);
      float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 3.0);
      float depthMix = clamp(0.42 + vHeight * 0.32, 0.0, 1.0);
      vec3 water = mix(uDeepColor, uShallowColor, depthMix);
      vec3 sky = mix(uSkyColor, vec3(0.82, 0.94, 0.96), 0.28);
      vec3 color = mix(water, sky, fresnel * 0.76);
      float specular = pow(max(dot(reflect(-sunDirection, normal), viewDirection), 0.0), 160.0);
      color += vec3(1.0, 0.82, 0.52) * specular * 1.35;
      float crest = smoothstep(0.38, 0.88, vHeight / (uWaveHeight + 0.001));
      float ripple = 0.5 + 0.5 * sin(vWorldPosition.x * 2.7 + vWorldPosition.z * 3.9 + uTime * 2.0);
      float foam = crest * smoothstep(0.58, 0.92, ripple) * 0.52;
      color = mix(color, vec3(0.88, 0.96, 0.94), foam);
      float distanceFade = smoothstep(1300.0, 2600.0, length(cameraPosition - vWorldPosition));
      color = mix(color, uSkyColor, distanceFade * 0.72);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  class Ocean {
    constructor(scene) {
      this.geometry = new THREE.PlaneGeometry(5000, 5000, 170, 170);
      this.geometry.rotateX(-Math.PI / 2);
      this.material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uWaveHeight: { value: 0.8 },
          uDeepColor: { value: new THREE.Color(0x07517a) },
          uShallowColor: { value: new THREE.Color(0x20c7bd) },
          uSkyColor: { value: new THREE.Color(0x8bc9d5) },
          uSunDirection: { value: new THREE.Vector3(-0.45, 0.72, -0.35).normalize() }
        },
        vertexShader,
        fragmentShader,
        side: THREE.DoubleSide
      });
      this.mesh = new THREE.Mesh(this.geometry, this.material);
      this.mesh.frustumCulled = false;
      scene.add(this.mesh);
    }

    update(time, config, palette) {
      this.material.uniforms.uTime.value = time;
      this.material.uniforms.uWaveHeight.value = config.waveHeight;
      if (palette) {
        this.material.uniforms.uDeepColor.value.set(palette.deep);
        this.material.uniforms.uShallowColor.value.set(palette.shallow);
        this.material.uniforms.uSkyColor.value.set(palette.sky);
      }
    }
  }

  globalThis.BeachCatamaran = globalThis.BeachCatamaran || {};
  globalThis.BeachCatamaran.Ocean = Ocean;
})();
