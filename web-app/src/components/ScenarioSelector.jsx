import React, { useState } from 'react';
import { Sliders, AlertOctagon, RotateCcw, Wrench, ShieldAlert, Sparkles, ChevronRight, Info } from 'lucide-react';

const SCENARIOS = [
  {
    id: 'E0',
    name: 'E0: Nominal Baseline',
    category: 'Ideal',
    shortDesc: 'All sensors operate at full nominal accuracy without corruption.',
    fullCause: 'Robot navigates dry flat terrain with clear laser visibility.',
    convImpact: 'Conventional EKF tracks well with 0.039m nominal error.',
    adaptResponse: 'ResilientNav keeps nominal covariance (S_k = 1.0).'
  },
  {
    id: 'E1',
    name: 'E1: LiDAR Gaussian Noise',
    category: 'LiDAR',
    shortDesc: 'Laser range measurement perturbation (±0.35m noise).',
    fullCause: 'Reflective metal surfaces or dust/fog particles causing beam scattering.',
    convImpact: 'Scan matching experiences jitter and distorted obstacle boundaries.',
    adaptResponse: 'Valid return ratio drops; R_lidar scales ×4.8 to reject noise spikes.'
  },
  {
    id: 'E2',
    name: 'E2: LiDAR Packet Dropout',
    category: 'LiDAR',
    shortDesc: '45% missing laser scan packets (simulating network saturation).',
    fullCause: 'Ethernet packet drops, USB bus contention, or temporary occlusion.',
    convImpact: 'Conventional SLAM loses tracking and slips out of map alignment.',
    adaptResponse: 'Dropout gating kicks in; covariance inflates to bridge blind intervals.'
  },
  {
    id: 'E3',
    name: 'E3: IMU Gyro Yaw Bias',
    category: 'IMU',
    shortDesc: 'Constant 0.15 rad/s angular offset on z-axis rate gyro.',
    fullCause: 'Uncalibrated gyro zero-bias or temperature shock on MEMS IMU.',
    convImpact: 'Rotational drift accumulates false heading turns.',
    adaptResponse: 'Cross-checked against wheel disparity; gyro innovation gated.'
  },
  {
    id: 'E4',
    name: 'E4: IMU Continuous Drift',
    category: 'IMU',
    shortDesc: 'Accelerating angular heading walk (0.02 rad/s² drift).',
    fullCause: 'Long-duration run without magnetometer or visual compass correction.',
    convImpact: 'Heading steadily diverges from ground truth.',
    adaptResponse: 'ResilientNav shifts rotational trust to LiDAR scan matching.'
  },
  {
    id: 'E5',
    name: 'E5: Wheel Slip (Traction Loss)',
    category: 'Odometry',
    shortDesc: '50% wheel slippage (wheels spin faster than the robot moves).',
    fullCause: 'Robot encounters wet vinyl flooring, slick oil, or a steep ramp.',
    convImpact: 'Conventional EKF predicts false forward travel because wheel speed is over-reported.',
    adaptResponse: 'Slip disparity reduces odom health; R_odom scales up to limit overshoot.'
  },
  {
    id: 'E7',
    name: 'E7: Complete Sensor Blackout',
    category: 'Critical',
    shortDesc: '100% loss of primary LiDAR feedback (sensor offline).',
    fullCause: 'Hardware disconnect, blown fuse, or total optical occlusion.',
    convImpact: 'Standard SLAM crashes or produces catastrophic map divergence.',
    adaptResponse: 'ResilientNav fully excludes dead sensor and falls back to kinematic dead reckoning.'
  },
  {
    id: 'E8',
    name: 'E8: Simultaneous Multi-Fault',
    category: 'Multi-Sensor',
    shortDesc: 'Wheel slip (40%) + LiDAR dropout (30%) + IMU bias (0.10 rad/s).',
    fullCause: 'Rough terrain, dust, and uncalibrated gyro bias occurring together.',
    convImpact: 'Conventional filter experiences multi-axis drift.',
    adaptResponse: 'Adaptive weighting balances the remaining valid cues.'
  },
  {
    id: 'E9',
    name: 'E9: Intermittent Recovery Cycle',
    category: 'Recovery',
    shortDesc: 'Periodic sensor degradation followed by health restoration.',
    fullCause: 'Intermittent loose cabling or alternating wet and dry floor zones.',
    convImpact: 'Conventional systems experience abrupt filter shocks.',
    adaptResponse: 'EMA smoothing restores trust gradually without oscillatory chatter.'
  }
];

export default function ScenarioSelector({
  selectedScenario,
  onSelectScenario,
  faults,
  onChangeFault,
  disabled = false,
  disabledReason = '',
}) {
  const currentSc = SCENARIOS.find(s => s.id === selectedScenario) || SCENARIOS[0];

  return (
    <div className={`bg-white rounded-lg border border-slate-200 p-4 space-y-3.5 shadow-sm ${disabled ? 'opacity-60' : ''}`}>
      {disabled && disabledReason && (
        <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {disabledReason}
        </div>
      )}
      
      {/* Title */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700">
            <Wrench className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 tracking-wide">
              Fault Injection Station
            </h3>
            <p className="text-xs text-slate-600">
              Benchmark Scenarios (E0 – E9) & Live Parameter Tuning
            </p>
          </div>
        </div>

        <span className="text-xs text-sky-700 px-2.5 py-1 rounded bg-sky-50 border border-sky-200 font-medium font-mono whitespace-nowrap shrink-0">
          Seed: 42
        </span>
      </div>

      {/* Preset Scenario Selector Buttons */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-slate-800 uppercase tracking-wider">
            Select Experimental Scenario:
          </span>
          <span className="text-slate-500">9 Empirical Presets</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SCENARIOS.map((sc) => {
            const isSelected = selectedScenario === sc.id;
            return (
              <button
                key={sc.id}
                disabled={disabled}
                onClick={() => onSelectScenario(sc.id)}
                className={`text-left p-3 rounded-lg transition-all border font-mono ${
                  isSelected
                    ? 'bg-sky-50 border-sky-500 text-slate-900 shadow-sm ring-1 ring-sky-500/30'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${isSelected ? 'text-sky-700' : 'text-slate-900'}`}>
                    {sc.id}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                    {sc.category}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-800 leading-snug mt-1">
                  {sc.name.split(': ')[1]}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* In-Depth Scenario Explanation Card */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-sm text-sky-800 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-sky-600" />
            Active Scenario: {currentSc.name}
          </span>
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
            {currentSc.category}
          </span>
        </div>

        <p className="text-slate-700 text-xs leading-relaxed">
          {currentSc.shortDesc}
        </p>

        <div className="space-y-1.5 pt-1 text-[11px] border-t border-slate-200">
          <div className="text-slate-600">
            <strong className="text-slate-800">Physical Origin:</strong> {currentSc.fullCause}
          </div>
          <div className="text-red-700">
            <strong className="text-red-800">Conventional Failure:</strong> {currentSc.convImpact}
          </div>
          <div className="text-emerald-700">
            <strong className="text-emerald-800">ResilientNav Adaptation:</strong> {currentSc.adaptResponse}
          </div>
        </div>
      </div>

      {/* Manual Fine-Tuning Sliders with Clear Captions */}
      <div className="pt-2 border-t border-slate-200 space-y-3.5">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-slate-800 uppercase tracking-wider">
            Manual Fault Parameter Knobs:
          </span>
          <span className="text-slate-500 text-[11px]">Real-time Injection</span>
        </div>

        <div className="space-y-3">
          
          {/* Wheel Slip Knob */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-900 font-medium">Wheel Slip (Traction Loss)</span>
              <span className="text-amber-700 font-bold font-mono">{(faults.wheel_slip * 100).toFixed(0)}%</span>
            </div>
            <input
              id="fault-wheel-slip"
              name="wheel_slip"
              disabled={disabled}
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={faults.wheel_slip}
              onChange={(e) => onChangeFault('wheel_slip', parseFloat(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer h-1.5 bg-slate-200 rounded"
            />
            <div className="text-[11px] text-slate-600">
              Simulates spinning drive wheels without forward motion (slick terrain)
            </div>
          </div>

          {/* LiDAR Dropout Knob */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-900 font-medium">LiDAR Packet Loss (Dropout)</span>
              <span className="text-amber-700 font-bold font-mono">{(faults.lidar_dropout * 100).toFixed(0)}%</span>
            </div>
            <input
              id="fault-lidar-dropout"
              name="lidar_dropout"
              disabled={disabled}
              type="range"
              min="0"
              max="1.0"
              step="0.05"
              value={faults.lidar_dropout}
              onChange={(e) => onChangeFault('lidar_dropout', parseFloat(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer h-1.5 bg-slate-200 rounded"
            />
            <div className="text-[11px] text-slate-600">
              Randomly drops laser beam returns (simulating communication loss / occlusion)
            </div>
          </div>

          {/* IMU Drift Knob */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-900 font-medium">IMU Gyro Yaw Drift</span>
              <span className="text-amber-700 font-bold font-mono">{faults.imu_drift.toFixed(3)} rad/s²</span>
            </div>
            <input
              id="fault-imu-drift"
              name="imu_drift"
              disabled={disabled}
              type="range"
              min="0"
              max="0.05"
              step="0.005"
              value={faults.imu_drift}
              onChange={(e) => onChangeFault('imu_drift', parseFloat(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer h-1.5 bg-slate-200 rounded"
            />
            <div className="text-[11px] text-slate-600">
              Accumulates uncorrected rotational bias over time (thermal heading walk)
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
