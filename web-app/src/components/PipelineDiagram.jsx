import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';

const STAGES = [
  {
    id: 'sensors',
    title: 'Sensor Measurements',
    sub: 'LiDAR, IMU, Wheel Odom',
  },
  {
    id: 'detect',
    title: 'Fault Detection',
    sub: 'Dropouts, slip & bias checks',
  },
  {
    id: 'health',
    title: 'Sensor Health Estimation',
    sub: 'EMA score H_k ∈ [0, 1]',
  },
  {
    id: 'cov',
    title: 'Adaptive Covariance Adjustment',
    sub: 'R_adaptive = R_nominal × S_k',
  },
  {
    id: 'ekf',
    title: 'EKF',
    sub: 'Weighted state fusion',
  },
  {
    id: 'nav',
    title: 'Navigation',
    sub: 'SLAM & path tracking',
  },
];

export default function PipelineDiagram({ health }) {
  const [activeStage, setActiveStage] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % STAGES.length);
    }, 1100);
    return () => clearInterval(id);
  }, []);

  const sensors = [
    {
      name: 'Wheel Odometry (/odom)',
      score: health?.odom?.score ?? 1.0,
      covScale: health?.odom?.covScale ?? 1.0,
      note: 'Adapted in ROS 2 (/odom → /odom_adaptive)',
    },
    {
      name: '6-Axis IMU (/imu/data)',
      score: health?.imu?.score ?? 1.0,
      covScale: health?.imu?.covScale ?? 1.0,
      note: 'Adapted in ROS 2 (/imu/data → /imu/data_adaptive)',
    },
    {
      name: '2D LiDAR (/scan)',
      score: health?.lidar?.score ?? 1.0,
      covScale: health?.lidar?.covScale ?? 1.0,
      note: 'Health monitored; ROS 2 scan covariance adaptation not yet integrated',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Animated 6-Stage Pipeline */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-stretch">
          {STAGES.map((stage, idx) => {
            const isActive = activeStage === idx;
            return (
              <div key={stage.id} className="flex items-center gap-1.5">
                <div
                  className={`flex-1 h-full rounded-[6px] border p-3 transition-all duration-300 ${
                    isActive
                      ? 'border-[#0284c7] bg-sky-50/70'
                      : 'border-[#e2e8f0] bg-[#f8fafc]'
                  }`}
                >
                  <div className="text-[11px] font-mono text-[#64748b] mb-1">
                    0{idx + 1}
                  </div>
                  <div className="text-[13px] font-bold text-[#0f172a] leading-snug">
                    {stage.title}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-1 leading-snug">
                    {stage.sub}
                  </div>
                </div>
                {idx < STAGES.length - 1 && (
                  <ArrowRight
                    className={`hidden lg:block w-3.5 h-3.5 shrink-0 transition-colors ${
                      isActive ? 'text-[#0284c7]' : 'text-[#cbd5e1]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Side-by-Side Sensor Health vs Covariance Inflation */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-[15px] font-bold text-[#0f172a]">
            Sensor Health vs. Covariance Inflation (Live from Comparison)
          </h3>
          <p className="text-[13px] text-[#475569]">
            As a sensor&apos;s health drops, its covariance multiplier rises, reducing the influence of those measurements in the EKF.
          </p>
        </div>

        <div className="space-y-3">
          {sensors.map((s) => {
            const pct = Math.round(s.score * 100);
            const barColor =
              s.score >= 0.8 ? 'bg-emerald-600' : s.score >= 0.45 ? 'bg-amber-500' : 'bg-red-600';
            const covText =
              !Number.isFinite(s.covScale) || s.covScale >= 1e5
                ? 'Gated (×10⁶)'
                : `×${s.covScale.toFixed(1)}`;
            const covPct = Math.min(100, (Math.log10(Math.max(1, Math.min(s.covScale, 1000))) / 3) * 100);

            return (
              <div
                key={s.name}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded bg-[#f8fafc] border border-[#e2e8f0]"
              >
                <div className="md:col-span-4">
                  <div className="text-[13px] font-semibold text-[#0f172a]">{s.name}</div>
                  <div className="text-[11px] text-[#64748b]">{s.note}</div>
                </div>

                {/* Health Bar */}
                <div className="md:col-span-4 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-[#475569]">Health (H_k)</span>
                    <span className="font-semibold text-[#0f172a]">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e2e8f0] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${barColor}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>

                {/* Covariance Inflation Bar */}
                <div className="md:col-span-4 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-[#475569]">Covariance Multiplier (S_k)</span>
                    <span className="font-semibold text-[#0369a1]">{covText}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#e2e8f0] overflow-hidden">
                    <div
                      className="h-full bg-[#0284c7] transition-all duration-200"
                      style={{ width: `${Math.max(4, covPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Progressive Disclosure for Mathematical & ROS 2 Details */}
        <div className="pt-2 border-t border-[#e2e8f0]">
          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0f172a] hover:text-[#0284c7]"
          >
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            <span>
              {showAdvanced
                ? 'Hide Mathematical Details & ROS 2 Diagnostics'
                : 'Advanced: Mathematical Formulation & ROS 2 Topic Mapping'}
            </span>
          </button>

          {showAdvanced && (
            <div className="mt-3 p-3.5 rounded bg-[#f8fafc] border border-[#e2e8f0] text-[12px] text-[#334155] space-y-2">
              <p>
                <strong>EMA Health Smoothing:</strong> Instantaneous checks (valid LiDAR beam ratio, wheel-vs-IMU disparity) are smoothed via{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#e2e8f0]">
                  H_k = α · s(t) + (1 - α) · H_(k-1)
                </code>{' '}
                (α = 0.20) to avoid noisy switching.
              </p>
              <p>
                <strong>Covariance Scaling:</strong> Nominal covariance matrices are multiplied by{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#e2e8f0]">
                  S_k = 1.0 + α_scale · (1.0 - H_k)^β
                </code>{' '}
                (with α_scale = 50.0, β = 2.0, and gated when H_k &lt; 0.20).
              </p>
              <p>
                <strong>ROS 2 Node Audit:</strong>{' '}
                <code className="font-mono">adaptive_fusion_node.py</code> subscribes to <code className="font-mono">/sensor_health</code>, <code className="font-mono">/odom</code>, and <code className="font-mono">/imu/data</code>, publishing <code className="font-mono">/odom_adaptive</code> and <code className="font-mono">/imu/data_adaptive</code>, which are wired into <code className="font-mono">ekf_adaptive.yaml</code> and <code className="font-mono">ekf_exclusion.yaml</code>.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Component Implementation Status */}
      <div className="bg-white rounded-[6px] border border-[#e2e8f0] p-4 sm:p-5 space-y-3">
        <h3 className="text-[14px] font-bold text-[#0f172a]">
          Implementation Status
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
          <div className="p-3 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              Implemented
            </span>
            <ul className="list-disc pl-4 text-[#334155] space-y-1">
              <li>Fault injection nodes with temporal schedules (<code className="font-mono">resilientnav_fault_injection</code>)</li>
              <li>EMA health scoring &amp; timestamp watchdogs (<code className="font-mono">resilientnav_sensor_health</code>)</li>
              <li>Odometry &amp; IMU covariance scaling (<code className="font-mono">resilientnav_adaptive_fusion</code>)</li>
              <li>Explicit EKF configs &amp; unified launch (<code className="font-mono">resilientnav_system.launch.py</code>)</li>
            </ul>
          </div>
          <div className="p-3 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
              Partially Integrated
            </span>
            <ul className="list-disc pl-4 text-[#334155] space-y-1">
              <li>Gazebo Harmonic multi-seed benchmark harness (<code className="font-mono">gazebo_harness.py</code> built; Ubuntu/Gazebo runs pending)</li>
              <li>Live <code className="font-mono">rosbridge_websocket</code> Workstation telemetry (awaiting live ROS 2 host run)</li>
            </ul>
          </div>
          <div className="p-3 rounded bg-[#f8fafc] border border-[#e2e8f0] space-y-1.5">
            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
              Planned
            </span>
            <ul className="list-disc pl-4 text-[#334155] space-y-1">
              <li>Adaptive 2D LiDAR (<code className="font-mono">/scan</code>) covariance conditioning in <code className="font-mono">adaptive_fusion_node.py</code> and SLAM Toolbox</li>
              <li>Automated Gazebo contact-sensor collision logging</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
