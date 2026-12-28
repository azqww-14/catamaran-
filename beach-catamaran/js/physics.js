(() => {
  const KNOT_TO_MS = 0.514444;
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

  function sampleWave(x, z, time, amplitude = 0.8) {
    const waves = [
      { x: 0.82, z: 0.57, length: 42, speed: 1.15, weight: 0.52 },
      { x: -0.35, z: 0.94, length: 23, speed: 1.55, weight: 0.27 },
      { x: 0.96, z: -0.28, length: 13, speed: 2.1, weight: 0.13 },
      { x: -0.72, z: -0.69, length: 7.5, speed: 2.8, weight: 0.08 }
    ];
    let height = 0;
    let gradientX = 0;
    let gradientZ = 0;
    for (const wave of waves) {
      const frequency = Math.PI * 2 / wave.length;
      const phase = frequency * (wave.x * x + wave.z * z) + time * wave.speed;
      const waveAmplitude = amplitude * wave.weight;
      height += waveAmplitude * Math.sin(phase);
      const derivative = waveAmplitude * frequency * Math.cos(phase);
      gradientX += wave.x * derivative;
      gradientZ += wave.z * derivative;
    }
    return { height, gradientX, gradientZ };
  }

  class SailingPhysics {
    constructor(config = {}) {
      this.config = {
        windKnots: 14,
        windFrom: 310 * DEG,
        waveHeight: 0.8,
        ...config
      };
      this.reset();
    }

    reset() {
      this.position = { x: 0, z: 70 };
      this.velocity = { x: 0, z: 0 };
      this.heading = 0;
      this.trim = 0.52;
      this.rudder = 0;
      this.heel = 0;
      this.pitch = 0;
      this.roll = 0;
      this.y = 0;
      this.time = 0;
      this.forwardSpeed = 0;
      this.lateralSpeed = 0;
      this.apparentWindKnots = 0;
      this.trueWindKnots = this.config.windKnots;
      this.twa = 0;
      this.sailPower = 0;
      this.trimError = 0;
      this.hullLift = 0;
      this.leeHullLift = 0;
      this.wave = sampleWave(this.position.x, this.position.z, 0, this.config.waveHeight);
      this.status = 'Prêt à naviguer';
    }

    setConfig(config) {
      this.config = { ...this.config, ...config };
      this.trueWindKnots = this.config.windKnots;
    }

    update(dt, input = {}) {
      const step = clamp(dt, 0.001, 0.05);
      this.time += step;
      const trimAxis = clamp((input.trimIn ? 1 : 0) - (input.trimOut ? 1 : 0), -1, 1);
      const rudderTarget = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0), -1, 1);
      this.trim = clamp(this.trim + trimAxis * step * 0.42, 0, 1);
      this.rudder += (rudderTarget - this.rudder) * Math.min(1, step * 5);

      const forward = { x: Math.sin(this.heading), z: -Math.cos(this.heading) };
      const right = { x: Math.cos(this.heading), z: Math.sin(this.heading) };
      const windFrom = this.config.windFrom;
      const windSpeed = this.config.windKnots * KNOT_TO_MS;
      const windVector = {
        x: -windSpeed * Math.sin(windFrom),
        z: windSpeed * Math.cos(windFrom)
      };
      const apparent = {
        x: windVector.x - this.velocity.x,
        z: windVector.z - this.velocity.z
      };
      const apparentSpeed = Math.max(0.001, Math.hypot(apparent.x, apparent.z));
      const apparentSource = { x: -apparent.x / apparentSpeed, z: -apparent.z / apparentSpeed };
      const alignment = clamp(forward.x * apparentSource.x + forward.z * apparentSource.z, -1, 1);
      this.twa = Math.acos(alignment);
      const sourceSide = apparentSource.x * right.x + apparentSource.z * right.z;
      const side = sourceSide >= 0 ? 1 : -1;
      this.forwardSpeed = this.velocity.x * forward.x + this.velocity.z * forward.z;
      this.lateralSpeed = this.velocity.x * right.x + this.velocity.z * right.z;
      this.trueWindKnots = this.config.windKnots;
      this.apparentWindKnots = apparentSpeed / KNOT_TO_MS;

      const optimalTrim = clamp((this.twa - 0.25) / 2.5, 0.1, 0.96);
      this.trimError = Math.abs(this.trim - optimalTrim);
      const trimEfficiency = Math.exp(-this.trimError * 3.1);
      const noGoFactor = this.twa < 0.38 ? this.twa / 0.38 : 1;
      const downwindFactor = this.twa > 2.75 ? 0.42 : 1;
      const anglePower = (0.25 + 0.75 * Math.sin(this.twa)) * noGoFactor * downwindFactor;
      const dynamicPressure = 0.5 * 1.225 * 30 * apparentSpeed * apparentSpeed;
      const aerodynamicForce = dynamicPressure * 0.42 * anglePower * trimEfficiency;
      const drive = aerodynamicForce * (0.42 + 0.58 * Math.sin(this.twa));
      const sideForce = aerodynamicForce * 0.42 * side;
      this.sailPower = clamp(aerodynamicForce / 420, 0, 1);

      const speed = Math.max(0.001, Math.hypot(this.velocity.x, this.velocity.z));
      const brake = input.brake ? 1 : 0;
      const drag = 12 * speed + 10 * speed * speed + brake * 190;
      const force = {
        x: forward.x * drive + right.x * sideForce - this.velocity.x / speed * drag,
        z: forward.z * drive + right.z * sideForce - this.velocity.z / speed * drag
      };
      force.x += -right.x * this.lateralSpeed * 190;
      force.z += -right.z * this.lateralSpeed * 190;

      const mass = 255 + (input.crew === 2 ? 75 : 0);
      this.velocity.x += force.x / mass * step;
      this.velocity.z += force.z / mass * step;
      if (Math.hypot(this.velocity.x, this.velocity.z) < 0.025 && drive < 8) {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }

      const steeringSpeed = Math.abs(this.forwardSpeed);
      const steeringAuthority = clamp(steeringSpeed / 2.2, 0, 1);
      const yawRate = this.rudder * steeringAuthority * (0.12 + Math.min(steeringSpeed, 8) * 0.035);
      this.heading = wrapAngle(this.heading + yawRate * step);
      this.position.x += this.velocity.x * step;
      this.position.z += this.velocity.z * step;

      const nextForward = { x: Math.sin(this.heading), z: -Math.cos(this.heading) };
      const nextRight = { x: Math.cos(this.heading), z: Math.sin(this.heading) };
      this.forwardSpeed = this.velocity.x * nextForward.x + this.velocity.z * nextForward.z;
      this.lateralSpeed = this.velocity.x * nextRight.x + this.velocity.z * nextRight.z;
      this.wave = sampleWave(this.position.x, this.position.z, this.time, this.config.waveHeight);
      const wavePitch = Math.atan(this.wave.gradientX * nextForward.x + this.wave.gradientZ * nextForward.z) * 0.7;
      const waveRoll = Math.atan(this.wave.gradientX * nextRight.x + this.wave.gradientZ * nextRight.z) * 0.42;
      const hikeFactor = input.hike ? 0.42 : 1;
      const targetHeel = clamp(sideForce * 0.0027 * hikeFactor, -0.68, 0.68);
      this.heel += (targetHeel - this.heel) * Math.min(1, step * 2.1);
      this.pitch += (wavePitch - this.pitch) * Math.min(1, step * 3.5);
      this.roll += (waveRoll - this.roll) * Math.min(1, step * 3.5);
      this.y += (this.wave.height * 0.72 - this.y) * Math.min(1, step * 4);
      this.hullLift = clamp((this.forwardSpeed - 4.2) / 5.5, 0, 1) * clamp(this.sailPower * 1.4, 0, 1);
      this.leeHullLift = clamp(this.hullLift + Math.abs(this.heel) * 0.32, 0, 1);

      if (this.twa < 0.38 && this.apparentWindKnots > 5) {
        this.status = 'Dans le vent · border ou virer';
      } else if (this.trimError > 0.34 && this.apparentWindKnots > 7) {
        this.status = 'Voiles mal réglées';
      } else if (Math.abs(this.forwardSpeed) < 0.35) {
        this.status = 'Presque à l’arrêt';
      } else if (this.hullLift > 0.35) {
        this.status = 'Une coque s’allège';
      } else {
        this.status = 'Navigation';
      }
      return this.telemetry();
    }

    telemetry() {
      return {
        x: this.position.x,
        z: this.position.z,
        y: this.y,
        heading: (this.heading * RAD + 360) % 360,
        speedKnots: Math.abs(this.forwardSpeed) / KNOT_TO_MS,
        trueWindKnots: this.trueWindKnots,
        apparentWindKnots: this.apparentWindKnots,
        heel: this.heel * RAD,
        pitch: this.pitch * RAD,
        roll: this.roll * RAD,
        trim: this.trim,
        rudder: this.rudder,
        twa: this.twa * RAD,
        sailPower: this.sailPower,
        trimError: this.trimError,
        hullLift: this.hullLift,
        leeHullLift: this.leeHullLift,
        status: this.status
      };
    }
  }

  const api = { SailingPhysics, sampleWave, KNOT_TO_MS, wrapAngle };
  globalThis.BeachCatamaran = globalThis.BeachCatamaran || {};
  Object.assign(globalThis.BeachCatamaran, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
