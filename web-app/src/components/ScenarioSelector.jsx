import React from 'react';
import { Sliders, AlertOctagon, RotateCcw, Wrench } from 'lucide-react';

const SCENARIOS = [
  { id: 'E0', name: 'E0: Healthy Baseline', desc: 'All sensors operating nominally' },
  { id: 'E1', name: 'E1: LiDAR Gaussian Noise', desc: 'Random distance perturbation on beams' },
  { id: 'E2', name: 'E2: LiDAR Packet Dropout', desc: '40% missing scan returns (NaNs)' },
  { id: 'E3', name: 'E3: IMU Gyro Yaw Bias', desc: 'Constant 0.15 rad/s angular offset' },
  { id: 'E4', name: 'E4: IMU Continuous Drift', desc: 'Accumulating orientation divergence' },
  { id: 'E5', name: 'E5: Wheel Slip (Traction Loss)', desc: 'Mechanical slippage dampening reported speed' },
  { id: 'E7', name: 'E7: Complete Sensor Blackout', desc: '100% loss of primary LiDAR feedback' },
  { id: 'E8', name: 'E8: Simultaneous Multi-Fault', desc: 'Severe multi-sensor corruption' },
  { id: 'E9', name: 'E9: Sensor Recovery Cycle', desc: 'Degradation followed by health restoration' }
];

export default function ScenarioSelector({
  selectedScenario,
  onSelectScenario,
  faults,
  onChangeFault
}) {
  return (
    <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 shadow-xl space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-[var(--color-rule-subtle)] text-xs font-mono">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-semibold text-white tracking-wide uppercase">
            Fault Injection Control Station
          </span>
        </div>
        <span className="text-[10px] text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/50">
          Deterministic Seed: 42
        </span>
      </div>

      {/* Preset Scenario Grid */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-mono font-medium text-[var(--color-ink-muted)] uppercase tracking-wider block">
          Preset Scenarios (E0 – E9)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SCENARIOS.map((sc) => {
            const isSelected = selectedScenario === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => onSelectScenario(sc.id)}
                className={`text-left p-2.5 rounded transition-all border text-xs font-mono ${
                  isSelected
                    ? 'bg-cyan-950/60 border-cyan-500/80 text-white shadow-sm ring-1 ring-cyan-500/30'
                    : 'bg-[var(--color-paper-2)]/50 border-[var(--color-rule)] text-[var(--color-ink-dim)] hover:border-gray-500 hover:text-white'
                }`}
              >
                <div className="font-semibold">{sc.name}</div>
                <div className="text-[10px] text-[var(--color-ink-muted)] truncate mt-0.5">
                  {sc.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Fine-Tuning Sliders */}
      <div className="pt-2 border-t border-[var(--color-rule-subtle)] space-y-3 font-mono text-xs">
        <label className="text-[11px] font-medium text-[var(--color-ink-muted)] uppercase tracking-wider block">
          Manual Fault Injection Knobs
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Wheel Slip Knob */}
          <div className="space-y-1 bg-[var(--color-paper-2)]/60 p-2.5 rounded border border-[var(--color-rule)]">
            <div className="flex justify-between text-[11px]">
              <span className="text-white">Wheel Slip (Traction)</span>
              <span className="text-amber-400 font-bold">{(faults.wheel_slip * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={faults.wheel_slip}
              onChange={(e) => onChangeFault('wheel_slip', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 h-1.5 bg-gray-700 rounded-lg cursor-pointer"
            />
          </div>

          {/* LiDAR Dropout Knob */}
          <div className="space-y-1 bg-[var(--color-paper-2)]/60 p-2.5 rounded border border-[var(--color-rule)]">
            <div className="flex justify-between text-[11px]">
              <span className="text-white">LiDAR Beam Dropout</span>
              <span className="text-amber-400 font-bold">{(faults.lidar_dropout * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1.0"
              step="0.05"
              value={faults.lidar_dropout}
              onChange={(e) => onChangeFault('lidar_dropout', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 h-1.5 bg-gray-700 rounded-lg cursor-pointer"
            />
          </div>

          {/* IMU Drift Knob */}
          <div className="space-y-1 bg-[var(--color-paper-2)]/60 p-2.5 rounded border border-[var(--color-rule)]">
            <div className="flex justify-between text-[11px]">
              <span className="text-white">IMU Angular Drift</span>
              <span className="text-amber-400 font-bold">{(faults.imu_drift * 100).toFixed(1)} &times;10⁻²</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.05"
              step="0.005"
              value={faults.imu_drift}
              onChange={(e) => onChangeFault('imu_drift', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 h-1.5 bg-gray-700 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
