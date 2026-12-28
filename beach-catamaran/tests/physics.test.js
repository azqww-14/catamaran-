const assert = require('node:assert/strict');
const { SailingPhysics, sampleWave, KNOT_TO_MS } = require('../js/physics.js');

function advance(physics, seconds, input = {}) {
  const steps = Math.round(seconds * 60);
  for (let index = 0; index < steps; index += 1) physics.update(1 / 60, input);
  return physics.telemetry();
}

const reach = new SailingPhysics({ windKnots: 14, windFrom: 310 * Math.PI / 180, waveHeight: 0 });
const reachState = advance(reach, 5);
assert.ok(reachState.speedKnots > 3, 'Le catamaran doit accélérer sur une allure portant');
assert.ok(reachState.apparentWindKnots > reachState.trueWindKnots, 'Le vent apparent doit inclure le mouvement du bateau');
assert.ok(reachState.x !== 0 || reachState.z !== 70, 'Le bateau doit se déplacer');

const noGo = new SailingPhysics({ windKnots: 14, windFrom: 0, waveHeight: 0 });
noGo.heading = 0;
const noGoState = advance(noGo, 5);
assert.ok(noGoState.speedKnots < 0.5, 'Une voile ne doit pas propulser le bateau dans le vent');
assert.match(noGoState.status, /vent/i);

const steering = new SailingPhysics({ windKnots: 14, windFrom: 310 * Math.PI / 180, waveHeight: 0 });
advance(steering, 5);
const initialHeading = steering.heading;
advance(steering, 1, { right: true });
assert.ok(Math.abs(steering.heading - initialHeading) > 0.05, 'La barre doit changer le cap une fois le bateau lancé');

const trimming = new SailingPhysics({ waveHeight: 0 });
const initialTrim = trimming.trim;
advance(trimming, 1, { trimIn: true });
assert.ok(trimming.trim > initialTrim, 'Border doit augmenter le réglage des voiles');
advance(trimming, 1, { trimOut: true });
assert.ok(trimming.trim < 0.94, 'Choquer doit réduire le réglage des voiles');

const waveA = sampleWave(12, -8, 4, 0.8);
const waveB = sampleWave(12, -8, 4, 0.8);
assert.deepEqual(waveA, waveB, 'La houle doit être déterministe');
assert.ok(Math.abs(waveA.height) <= 0.8, 'La somme des amplitudes ne doit pas dépasser la houle configurée');
assert.equal(KNOT_TO_MS > 0.5 && KNOT_TO_MS < 0.52, true);

const speedChallenge = new SailingPhysics({ windKnots: 14, windFrom: 310 * Math.PI / 180, waveHeight: 0 });
for (let index = 0; index < 1800; index += 1) {
  speedChallenge.trim = Math.max(0.1, Math.min(0.96, (speedChallenge.twa - 0.25) / 2.5));
  speedChallenge.update(1 / 60, {});
}
assert.ok(speedChallenge.telemetry().speedKnots >= 12, 'Le défi de vitesse doit être atteignable avec un bon réglage');
assert.ok(speedChallenge.telemetry().speedKnots <= 18, 'La traînée doit limiter la vitesse excessive');

console.log('Physics tests: 8 assertion groups passed');
