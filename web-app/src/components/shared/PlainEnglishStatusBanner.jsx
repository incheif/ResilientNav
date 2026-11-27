import React from 'react';
import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { DATA_SOURCE_MODES } from '../../types/telemetry';

/**
 * Translates live sensor health + fault state into a single plain-English sentence
 * so any layman or engineer immediately understands what is happening in the 3D scene.
 */
export default function PlainEnglishStatusBanner({ snapshot, selectedScenario, activeMode }) {
  const { health, dataSource, connectionStatus } = snapshot;

  if (dataSource === DATA_SOURCE_MODES.LIVE_ROS && connectionStatus !== 'connected') {
    return (
      <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-1)] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-300">
        <Info className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          <strong>Live ROS 2 Mode:</strong> Waiting for connection to <code className="font-mono text-cyan-300">rosbridge_websocket</code>. Switch to <strong>DEMO MODE</strong> in the top bar to preview without Gazebo running.
        </span>
      </div>
    );
  }

  const degraded = [];
  if (health.odom?.score !== null && health.odom.score < 0.85) {
    degraded.push(`Wheel Odometry (${health.odom.status}, ×${health.odom.covScale?.toFixed(1) ?? '1.0'} cov)`);
  }
  if (health.lidar?.score !== null && health.lidar.score < 0.85) {
    degraded.push(`2D LiDAR (${health.lidar.status}, ×${health.lidar.covScale?.toFixed(1) ?? '1.0'} cov)`);
  }
  if (health.imu?.score !== null && health.imu.score < 0.85) {
    degraded.push(`IMU (${health.imu.status}, ×${health.imu.covScale?.toFixed(1) ?? '1.0'} cov)`);
  }

  const isHealthy = degraded.length === 0;

  return (
    <div
      className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
        isHealthy
          ? 'border-emerald-800/40 bg-emerald-950/20 text-slate-200'
          : 'border-amber-700/40 bg-amber-950/20 text-slate-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isHealthy ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
        )}
        <span>
          {isHealthy ? (
            <>
              <strong>What&apos;s happening ({selectedScenario}):</strong> All 3 sensors are healthy. Both standard and adaptive navigation track the green true path closely.
            </>
          ) : (
            <>
              <strong>What&apos;s happening ({selectedScenario}):</strong> Fault detected on{' '}
              <span className="text-amber-300 font-medium">{degraded.join(', ')}</span>.{' '}
              {activeMode === 'conventional'
                ? 'Standard EKF trusts the broken sensor blindly — watch the red line drift off course.'
                : 'ResilientNav automatically lowers trust in the bad sensor so the cyan line stays on the green true path.'}
            </>
          )}
        </span>
      </div>
    </div>
  );
}
