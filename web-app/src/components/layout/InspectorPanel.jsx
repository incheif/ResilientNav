import React from 'react';
import { PanelRightClose, PanelRightOpen, Layers, Radio } from 'lucide-react';
import { DATA_SOURCE_MODES, PRESENTATION_MODES } from '../../types/telemetry';

export default function InspectorPanel({
  snapshot,
  presentationMode,
  selectedScenario,
  activeMode,
  collapsed,
  onToggleCollapse,
}) {
  if (collapsed) {
    return (
      <aside className="w-9 border-l border-[var(--color-rule)] bg-[var(--color-paper-1)] flex flex-col items-center py-2 shrink-0">
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-[var(--color-paper-2)]"
          title="Open Inspector"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  const { telemetry, health, topics, dataSource } = snapshot;
  const isEngineer = presentationMode === PRESENTATION_MODES.ENGINEER;

  return (
    <aside className="w-72 xl:w-80 border-l border-[var(--color-rule)] bg-[var(--color-paper-1)] flex flex-col shrink-0 overflow-y-auto">
      <div className="h-9 px-3 border-b border-[var(--color-rule-subtle)] flex items-center justify-between shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          {isEngineer ? 'Engineer Inspector' : 'Operations Inspector'}
        </span>
        <button
          onClick={onToggleCollapse}
          className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-[var(--color-paper-2)]"
          title="Collapse Inspector"
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-3 space-y-4 text-xs">
        {/* Data Origin Banner */}
        <div
          className={`px-2.5 py-2 rounded border text-[11px] ${
            dataSource === DATA_SOURCE_MODES.DEMO
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-[var(--color-paper-2)] border-[var(--color-rule)] text-slate-700'
          }`}
        >
          <div className="font-semibold">
            {dataSource === DATA_SOURCE_MODES.DEMO ? 'DEMO MODE (Synthetic)' : 'LIVE ROS MODE'}
          </div>
          <div className="text-[10px] text-slate-600 mt-0.5">
            {dataSource === DATA_SOURCE_MODES.DEMO
              ? 'Values are locally generated for visualization.'
              : 'Requires rosbridge_websocket on ws://localhost:9090.'}
          </div>
        </div>

        {/* Robot Pose & Kinematics */}
        <section className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Robot State ({telemetry.frameId})
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
            <div className="bg-[var(--color-paper)] px-2.5 py-1.5 rounded border border-slate-200 flex justify-between">
              <span className="text-slate-500">X</span>
              <span className="text-slate-900 font-medium">{telemetry.x.toFixed(3)} m</span>
            </div>
            <div className="bg-[var(--color-paper)] px-2.5 py-1.5 rounded border border-slate-200 flex justify-between">
              <span className="text-slate-500">Y</span>
              <span className="text-slate-900 font-medium">{telemetry.y.toFixed(3)} m</span>
            </div>
            <div className="bg-[var(--color-paper)] px-2.5 py-1.5 rounded border border-slate-200 flex justify-between">
              <span className="text-slate-500">Yaw</span>
              <span className="text-slate-900 font-medium">{((telemetry.heading * 180) / Math.PI).toFixed(1)}°</span>
            </div>
            <div className="bg-[var(--color-paper)] px-2.5 py-1.5 rounded border border-slate-200 flex justify-between">
              <span className="text-slate-500">Vx</span>
              <span className="text-slate-900 font-medium">{telemetry.linear_v.toFixed(2)} m/s</span>
            </div>
          </div>
        </section>

        {/* Active Configuration */}
        <section className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active Configuration
          </div>
          <div className="bg-[var(--color-paper)] p-2.5 rounded border border-slate-200 space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Scenario</span>
              <span className="text-sky-700 font-semibold">{selectedScenario}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fusion</span>
              <span className="text-slate-900 font-medium uppercase">{activeMode}</span>
            </div>
          </div>
        </section>

        {/* Compact Sensor Health Summary */}
        <section className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Sensor Health
          </div>
          <div className="space-y-1.5 font-mono text-[11px]">
            {[
              { id: 'lidar', label: '2D LiDAR', data: health.lidar },
              { id: 'imu', label: '6-Axis IMU', data: health.imu },
              { id: 'odom', label: 'Wheel Odom', data: health.odom },
            ].map((s) => {
              const scoreText = s.data.score !== null ? s.data.score.toFixed(2) : '--';
              return (
                <div
                  key={s.id}
                  className="bg-[var(--color-paper)] px-2.5 py-1.5 rounded border border-slate-200 flex items-center justify-between"
                >
                  <span className="text-slate-800">{s.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600">{scoreText}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        s.data.status === 'HEALTHY'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : s.data.status === 'DEGRADED'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : s.data.status === 'UNAVAILABLE'
                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {s.data.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Engineer-Only Section: TF Tree & Topic Availability */}
        {isEngineer && (
          <>
            <section className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                REP-105 TF Tree
              </div>
              <div className="bg-[var(--color-paper)] p-2.5 rounded border border-slate-200 font-mono text-[10px] text-slate-700 space-y-0.5">
                <div>map</div>
                <div className="pl-2 text-slate-500">└─ odom</div>
                <div className="pl-4 text-slate-500">└─ base_footprint</div>
                <div className="pl-6 text-slate-700">└─ base_link</div>
                <div className="pl-8 text-sky-700">├─ laser_frame</div>
                <div className="pl-8 text-sky-700">├─ imu_frame</div>
                <div className="pl-8 text-slate-500">└─ left/right_wheel</div>
              </div>
            </section>

            <section className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                ROS 2 Topic Status
              </div>
              <div className="bg-[var(--color-paper)] p-2 rounded border border-slate-200 font-mono text-[10px] space-y-1">
                {Object.entries(topics).map(([topic, info]) => (
                  <div key={topic} className="flex items-center justify-between">
                    <span className="text-slate-700 truncate">{topic}</span>
                    <span className={info.available ? 'text-emerald-700' : 'text-slate-500'}>
                      {info.available ? `${info.hz.toFixed(1)} Hz` : 'unavailable'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
