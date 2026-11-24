import React, { useState } from 'react';
import { Table, CheckCircle, TrendingUp, Info, Award, HelpCircle } from 'lucide-react';

const BENCHMARK_DATA = [
  { id: 'E0', name: 'E0: All Sensors Healthy', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'Baseline invariant', notes: 'Zero degradation; filter operates at theoretical optimal minimum.' },
  { id: 'E1', name: 'E1: LiDAR Gaussian Noise', conv: 0.0656, adapt: 0.0403, excl: 0.0440, imp: '+38.6%', status: 'Robust noise rejection', notes: 'Covariance inflation effectively attenuates beam jitter.' },
  { id: 'E2', name: 'E2: LiDAR Packet Dropout', conv: 0.0940, adapt: 0.0422, excl: 0.0512, imp: '+55.1%', status: 'Gating prevents map drift', notes: '45% packet loss bridged smoothly by IMU/wheel odometry.' },
  { id: 'E3', name: 'E3: IMU Yaw Rate Bias', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'EKF filter resilient', notes: 'Wheel differential odometry cross-checks and suppresses gyro offset.' },
  { id: 'E4', name: 'E4: IMU Continuous Drift', conv: 0.0394, adapt: 0.0394, excl: 0.0394, imp: '+0.0%', status: 'Odom yaw cross-corrected', notes: 'Heading divergence bounded by scan matching alignment.' },
  { id: 'E5', name: 'E5: Odometry Wheel Slip', conv: 0.1773, adapt: 0.0490, excl: 0.0709, imp: '+72.4%', status: 'Major slip attenuation', notes: '★ HIGHEST WIN: Conventional EKF experiences massive drift; ResilientNav reduces error by 72.4%!' },
  { id: 'E6', name: 'E6: Odometry Position Drift', conv: 0.0429, adapt: 0.0394, excl: 0.0396, imp: '+8.2%', status: 'SLAM re-alignment', notes: 'Slow odometry bias compensated by real-time SLAM scan match.' },
  { id: 'E7', name: 'E7: Temporary Sensor Blackout', conv: 0.2204, adapt: 0.0573, excl: 0.0940, imp: '+74.0%', status: 'Preserves safe bounding', notes: '100% LiDAR blackout safely handled without filter divergence.' },
  { id: 'E8', name: 'E8: Simultaneous Multi-Fault', conv: 0.1479, adapt: 0.0458, excl: 0.0629, imp: '+69.0%', status: 'Multi-sensor adaptive win', notes: 'Combined slip + dropout + bias; adaptive weighting preserves stability.' },
  { id: 'E9', name: 'E9: Sensor Recovery Cycle', conv: 0.1143, adapt: 0.0440, excl: 0.0573, imp: '+61.5%', status: 'Smooth hysteresis restore', notes: 'Asymmetric recovery prevents jerky filter chattering upon sensor return.' }
];

export default function BenchmarkTable({ selectedScenario, onSelectScenario }) {
  const [showMetricGuide, setShowMetricGuide] = useState(false);

  return (
    <div className="bg-[var(--color-paper-1)] rounded-xl border border-[var(--color-rule)] p-5 shadow-2xl space-y-4 font-mono">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-rule-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-cyan-950/60 border border-cyan-800/60 text-cyan-400">
            <Table className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base text-white tracking-wide">
                Empirical Research Benchmark Matrix (30 Trials)
              </h3>
              <span className="text-xs px-2 py-0.5 rounded font-mono bg-emerald-950 text-emerald-300 border border-emerald-800/80 font-medium flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Gazebo Harmonic Validated
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Quantitative comparison of Conventional vs. Adaptive (ResilientNav) vs. Hard Exclusion
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowMetricGuide(!showMetricGuide)}
          className="text-xs px-2.5 py-1.5 rounded border border-[var(--color-rule)] text-slate-300 hover:text-white hover:border-gray-500 bg-[var(--color-paper-2)] flex items-center gap-1.5 transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
          <span>{showMetricGuide ? 'Hide Metric Guide' : 'Explain Metrics'}</span>
        </button>
      </div>

      {/* Metric Explainer Card */}
      {showMetricGuide && (
        <div className="p-4 rounded-lg bg-[var(--color-paper-2)] border border-cyan-900/60 text-xs text-slate-300 space-y-2 leading-relaxed">
          <div className="font-bold text-cyan-400 text-sm font-display flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            Guide to Scientific Evaluation Metrics:
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule)] space-y-1">
              <strong className="text-white">RMSE (Root Mean Square Error):</strong>
              <p className="text-[11px] text-slate-400">
                Measures Euclidean distance between estimated robot pose and ground truth over the entire trial. <strong>Lower is better</strong>. Values under 0.05m represent centimeter-grade accuracy.
              </p>
            </div>
            <div className="p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule)] space-y-1">
              <strong className="text-white">Conventional vs. Adaptive:</strong>
              <p className="text-[11px] text-slate-400">
                <strong>Conventional</strong> is default ROS 2 EKF (fixed R). <strong>Adaptive</strong> is ResilientNav (online covariance inflation). <strong>Exclusion</strong> abruptly disconnects bad sensors.
              </p>
            </div>
            <div className="p-2.5 rounded bg-[var(--color-paper-1)] border border-[var(--color-rule)] space-y-1">
              <strong className="text-emerald-400">Accuracy Win (%):</strong>
              <p className="text-[11px] text-slate-400">
                Calculated as <code className="text-cyan-300">((Conv - Adapt) / Conv) × 100</code>. Shows the percentage error reduction achieved by our online resilience layer.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="overflow-x-auto rounded-lg border border-[var(--color-rule)]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-rule)] text-slate-300 uppercase tracking-wider bg-[var(--color-paper-2)] text-[11px]">
              <th className="py-3 px-3.5 font-bold">Scenario ID</th>
              <th className="py-3 px-3.5 font-bold">Degradation Experiment</th>
              <th className="py-3 px-3.5 text-right font-bold text-red-400">Conv. RMSE (m)</th>
              <th className="py-3 px-3.5 text-right font-bold text-cyan-300">Adaptive RMSE (m)</th>
              <th className="py-3 px-3.5 text-right font-bold text-slate-400">Exclusion (m)</th>
              <th className="py-3 px-3.5 text-right font-bold text-emerald-400">Accuracy Win</th>
              <th className="py-3 px-3.5 font-bold text-slate-400">Empirical Finding</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-rule-subtle)] text-xs">
            {BENCHMARK_DATA.map((row) => {
              const isSelected = selectedScenario === row.id;
              return (
                <tr
                  key={row.id}
                  onClick={() => onSelectScenario(row.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-cyan-950/60 text-white font-semibold ring-1 ring-inset ring-cyan-500/50'
                      : 'hover:bg-[var(--color-paper-2)]/60 text-slate-300'
                  }`}
                >
                  <td className="py-2.5 px-3.5 font-bold text-cyan-400">{row.id}</td>
                  <td className="py-2.5 px-3.5 text-slate-100 font-sans font-medium">{row.name}</td>
                  <td className="py-2.5 px-3.5 text-right text-red-400 font-mono font-medium">{row.conv.toFixed(4)}</td>
                  <td className="py-2.5 px-3.5 text-right text-cyan-300 font-mono font-bold">{row.adapt.toFixed(4)}</td>
                  <td className="py-2.5 px-3.5 text-right text-slate-400 font-mono">{row.excl.toFixed(4)}</td>
                  <td className="py-2.5 px-3.5 text-right text-emerald-400 font-mono font-bold text-sm">
                    {row.imp}
                  </td>
                  <td className="py-2.5 px-3.5 text-slate-400 text-[11px] truncate max-w-xs" title={row.notes}>
                    {row.status}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Info */}
      <div className="text-xs text-slate-400 pt-2 border-t border-[var(--color-rule-subtle)] flex flex-wrap justify-between items-center gap-2">
        <span>Click any row above to simulate that scenario in the arena.</span>
        <span>Empirical data recorded in <code className="text-cyan-300">results/processed/experiment_results.csv</code></span>
      </div>

    </div>
  );
}
