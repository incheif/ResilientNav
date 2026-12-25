import { DATA_SOURCE_MODES, createEmptySnapshot } from '../types/telemetry.js';

/**
 * High-frequency mutable store for 3D rendering + throttled subscriber notifications for React UI.
 * Prevents 30-60 Hz React re-renders while keeping Three.js frame updates smooth.
 */
export class TelemetryStore {
  constructor(initialSource = DATA_SOURCE_MODES.DEMO) {
    this.snapshot = createEmptySnapshot(initialSource);
    this.listeners = new Set();
    this.logs = [];
    this._lastNotifyMs = 0;
    this._uiThrottleMs = 100; // ~10 Hz max for React UI
  }

  getSnapshot() {
    return this.snapshot;
  }

  getLogs() {
    return this.logs;
  }

  addLog(level, source, message) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestampMs: Date.now(),
      level,
      source,
      message,
    };
    this.logs = [entry, ...this.logs.slice(0, 149)];
    this._notify(true);
  }

  updateSnapshot(partialOrNext, forceNotify = false) {
    this.snapshot =
      typeof partialOrNext === 'function'
        ? partialOrNext(this.snapshot)
        : { ...this.snapshot, ...partialOrNext };

    const now = performance.now();
    if (forceNotify || now - this._lastNotifyMs >= this._uiThrottleMs) {
      this._notify(true);
    }
  }

  reset(dataSource) {
    this.snapshot = createEmptySnapshot(dataSource || this.snapshot.dataSource);
    this._notify(true);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notify() {
    this._lastNotifyMs = performance.now();
    this.listeners.forEach((fn) => fn(this.snapshot, this.logs));
  }
}
