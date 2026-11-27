import React, { useState } from 'react';
import { Terminal, Radio, RefreshCw } from 'lucide-react';
import { DATA_SOURCE_MODES } from '../../types/telemetry';

export default function SystemLogsView({
  snapshot,
  logs,
  rosUrl = 'ws://localhost:9090',
  onUpdateRosUrl,
  onReconnectRos,
}) {
  const [urlInput, setUrlInput] = useState(rosUrl);

  const handleApplyUrl = (e) => {
    e.preventDefault();
    onUpdateRosUrl?.(urlInput.trim());
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display font-bold text-sm text-white">
              Transport & ROS 2 Topic Diagnostics
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Source: {snapshot.dataSource === DATA_SOURCE_MODES.DEMO ? 'DEMO MODE' : 'LIVE ROS MODE'} · Status: {snapshot.connectionStatus}
          </span>
        </div>

        {/* Rosbridge WebSocket Endpoint */}
        <form onSubmit={handleApplyUrl} className="flex flex-wrap items-center gap-2 text-xs">
          <label className="text-slate-400 font-medium">rosbridge URL:</label>
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            className="flex-1 min-w-[220px] bg-[var(--color-paper)] border border-[var(--color-rule)] rounded px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            placeholder="ws://localhost:9090"
          />
          <button type="submit" className="btn-workbench py-1 px-3 text-xs">
            Apply URL
          </button>
          {snapshot.dataSource === DATA_SOURCE_MODES.LIVE_ROS && (
            <button
              type="button"
              onClick={onReconnectRos}
              className="btn-workbench py-1 px-3 text-xs text-cyan-300 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reconnect</span>
            </button>
          )}
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-xs">
          {Object.entries(snapshot.topics).map(([topic, info]) => (
            <div
              key={topic}
              className="bg-[var(--color-paper)] px-3 py-2 rounded border border-[var(--color-rule-subtle)] flex items-center justify-between"
            >
              <span className="text-slate-200">{topic}</span>
              <span className={info.available ? 'text-emerald-400' : 'text-slate-500'}>
                {info.available ? `${info.hz.toFixed(1)} Hz` : 'unavailable'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <h3 className="font-display font-bold text-sm text-white">Event & Connection Log</h3>
        </div>
        <div className="bg-[var(--color-paper)] rounded border border-[var(--color-rule-subtle)] p-2.5 max-h-80 overflow-y-auto font-mono text-[11px] space-y-1">
          {logs.length === 0 ? (
            <div className="text-slate-500">No log entries recorded yet.</div>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="flex items-start gap-2">
                <span className="text-slate-500 shrink-0">
                  {new Date(entry.timestampMs).toLocaleTimeString()}
                </span>
                <span className="text-cyan-400 shrink-0">[{entry.source}]</span>
                <span className="text-slate-300">{entry.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
