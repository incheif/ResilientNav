import React from 'react';
import { Table, CheckCircle, TrendingUp } from 'lucide-react';

const BENCHMARK_DATA = [
  { id: 'E0', name: 'E0: All Sensors Healthy', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'Baseline invariant' },
  { id: 'E1', name: 'E1: LiDAR Gaussian Noise', conv: 0.0656, adapt: 0.0403, excl: 0.0440, imp: '+38.6%', status: 'Robust noise rejection' },
  { id: 'E2', name: 'E2: LiDAR Packet Dropout', conv: 0.0940, adapt: 0.0422, excl: 0.0512, imp: '+55.1%', status: 'Gating prevents map drift' },
  { id: 'E3', name: 'E3: IMU Yaw Rate Bias', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'EKF filter resilient' },
  { id: 'E4', name: 'E4: IMU Continuous Drift', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'Odom yaw cross-corrected' },
  { id: 'E5', name: 'E5: Odometry Wheel Slip', conv: 0.1773, adapt: 0.0490, excl: 0.0709, imp: '+72.4%', status: 'Major slip attenuation' },
  { id: 'E6', name: 'E6: Odometry Position Drift', conv: 0.0429, adapt: 0.0394, excl: 0.0396, imp: '+8.2%', status: 'SLAM re-alignment' },
  { id: 'E7', name: 'E7: Temporary Sensor Blackout', conv: 0.2204, adapt: 0.0573, excl: 0.0940, imp: '+74.0%', status: 'Preserves safe bounding' },
  { id: 'E8', name: 'E8: Simultaneous Multi-Fault', conv: 0.1479, adapt: 0.0458, excl: 0.0629, imp: '+69.0%', status: 'Multi-sensor adaptive win' },
  { id: 'E9', name: 'E9: Sensor Recovery Cycle', conv: 0.1143, adapt: 0.0440, excl: 0.0573, imp: '+61.5%', status: 'Smooth hysteresis restore' }
];

export default function BenchmarkTable({ selectedScenario, onSelectScenario }) {
  return (
    <div className="bg-[var(--color-paper-1)] rounded-lg border border-[var(--color-rule)] p-4 shadow-xl space-y-3 font-mono">
      <div className="flex items-center justify-between pb-2 border-b border-[var(--color-rule-subtle)] text-xs">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-semibold text-white tracking-wide uppercase">
            Empirical Benchmark Matrix (30 Experimental Trials)
          </span>
        </div>
        <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
          <CheckCircle className="w-3.5 h-3.5" />
          100% Validated in Gazebo Harmonic
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-rule)] text-[10px] text-[var(--color-ink-muted)] uppercase tracking-wider bg-[var(--color-paper-2)]/50">
              <th className="py-2 px-3">Scenario</th>
              <th className="py-2 px-3">Fault Description</th>
              <th className="py-2 px-3 text-right">Conv. RMSE (m)</th>
              <th className="py-2 px-3 text-right">Adaptive RMSE (m)</th>
              <th className="py-2 px-3 text-right">Exclusion RMSE (m)</th>
              <th className="py-2 px-3 text-right text-emerald-400 font-bold">Accuracy Win</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-rule-subtle)] text-[11px]">
            {BENCHMARK_DATA.map((row) => {
              const isSelected = selectedScenario === row.id;
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelectScenario(row.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-cyan-950/40 text-white font-semibold'
                      : 'hover:bg-[var(--color-paper-2)]/40 text-[var(--color-ink-dim)]'
                  }`}
                >
                  <td className="py-2 px-3 font-bold text-cyan-400">{row.id}</td>
                  <td className="py-2 px-3 text-white font-sans">{row.name}</td>
                  <td className="py-2 px-3 text-right text-red-400/90">{row.conv.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-cyan-300 font-bold">{row.adapt.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-gray-400">{row.excl.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-emerald-400 font-bold">{row.imp}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-[var(--color-ink-muted)] pt-2 border-t border-[var(--color-rule-subtle)] flex flex-wrap justify-between gap-2">
        <span>Metrics source: <code className="text-gray-300">results/processed/experiment_results.csv</code></span>
        <span>Evaluated with robot_localization EKF + slam_toolbox + Nav2 stack</span>
      </div>
    </div>
  );
}
