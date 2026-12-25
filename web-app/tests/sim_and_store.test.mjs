import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ComparisonSimEngine,
  COMPARISON_PRESETS,
} from '../src/services/ComparisonSimEngine.js';
import { TelemetryStore } from '../src/services/TelemetryStore.js';
import { DATA_SOURCE_MODES } from '../src/types/telemetry.js';

test('ComparisonSimEngine is deterministic for identical random seeds', () => {
  const a = new ComparisonSimEngine(42);
  const b = new ComparisonSimEngine(42);
  for (let i = 0; i < 40; i += 1) {
    a.step(0.05);
    b.step(0.05);
  }
  const sa = a.getSnapshot();
  const sb = b.getSnapshot();
  assert.equal(sa.conventional.rmse, sb.conventional.rmse);
  assert.equal(sa.resilient.rmse, sb.resilient.rmse);
  assert.equal(sa.conventional.currentError, sb.conventional.currentError);
});

test('ComparisonSimEngine mode switching distinguishes adaptive and exclusion', () => {
  const sim = new ComparisonSimEngine(42);
  const blackout = COMPARISON_PRESETS.find((p) => p.id === 'E7');
  sim.setFaults(blackout.faults, 1.0);
  sim.setRightMode('exclusion');
  for (let i = 0; i < 20; i += 1) sim.step(0.05);
  const exclSnap = sim.getSnapshot();
  assert.equal(exclSnap.health.lidar.covScale, Infinity);

  sim.setRightMode('adaptive');
  sim.reset();
  sim.setFaults(blackout.faults, 1.0);
  for (let i = 0; i < 20; i += 1) sim.step(0.05);
  const adaptSnap = sim.getSnapshot();
  assert.ok(Number.isFinite(adaptSnap.health.lidar.covScale));
});

test('ComparisonSimEngine reset and restoreSensors clear faults and record recovery', () => {
  const sim = new ComparisonSimEngine(42);
  const slip = COMPARISON_PRESETS.find((p) => p.id === 'E5');
  sim.setFaults(slip.faults, 1.0);
  for (let i = 0; i < 40; i += 1) sim.step(0.05);
  assert.ok(sim.getSnapshot().conventional.rmse > 0);

  sim.restoreSensors();
  assert.equal(sim.hasActiveFault(), false);

  sim.reset();
  assert.equal(sim.getSnapshot().t, 0);
  assert.equal(sim.getSnapshot().conventional.collisions, 0);
});

test('TelemetryStore leaves LIVE_ROS health scores null (unavailable) before messages arrive', () => {
  const store = new TelemetryStore(DATA_SOURCE_MODES.LIVE_ROS);
  const snap = store.getSnapshot();
  assert.equal(snap.health.lidar.score, null);
  assert.equal(snap.health.imu.score, null);
  assert.equal(snap.health.odom.score, null);
  assert.equal(snap.health.lidar.status, 'UNAVAILABLE');
});
