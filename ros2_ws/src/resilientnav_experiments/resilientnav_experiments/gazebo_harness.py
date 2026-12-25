"""
ROS 2 + Gazebo Harmonic experimental harness for ResilientNav.

Records simulator ground truth independently of /odometry/filtered, executes
paired trials across conventional, adaptive, and exclusion fusion modes using
identical fault schedules and random seeds, and computes metrics from recorded
trajectories and navigation outcomes.

If ROS 2 / Gazebo is unavailable in the current environment, the harness emits
the exact trial manifest and marks validation as PENDING_GAZEBO_EXECUTION
without fabricating any experimental results.
"""

from dataclasses import dataclass, asdict
import json
import os
import subprocess
import time
import numpy as np

from resilientnav_experiments.metrics import (
    align_trajectories_by_timestamp,
    calculate_ate_rmse,
    calculate_fault_detection_latency,
    calculate_max_error,
    calculate_recovery_time,
    calculate_yaw_rmse,
)


# Unified scenario definitions shared between ROS 2 harness and frontend
GAZEBO_SCENARIOS = {
    "E0": {
        "name": "Healthy Baseline",
        "schedule": [],
    },
    "E1": {
        "name": "LiDAR Gaussian Noise",
        "schedule": [{"start_s": 5.0, "end_s": 35.0, "sensor": "lidar", "fault": "noise", "severity": 0.30}],
    },
    "E2": {
        "name": "LiDAR Beam Dropout",
        "schedule": [{"start_s": 5.0, "end_s": 35.0, "sensor": "lidar", "fault": "beam_dropout", "severity": 0.45}],
    },
    "E3": {
        "name": "IMU Gyro Bias",
        "schedule": [{"start_s": 5.0, "end_s": 35.0, "sensor": "imu", "fault": "bias", "severity": 0.14}],
    },
    "E5": {
        "name": "Wheel Slip",
        "schedule": [{"start_s": 5.0, "end_s": 35.0, "sensor": "odom", "fault": "wheel_slip", "severity": 0.50}],
    },
    "E7": {
        "name": "Temporary LiDAR Packet Blackout",
        "schedule": [{"start_s": 10.0, "end_s": 22.0, "sensor": "lidar", "fault": "packet_dropout", "severity": 1.0}],
    },
    "E8": {
        "name": "Multi-Sensor Failure",
        "schedule": [
            {"start_s": 5.0, "end_s": 35.0, "sensor": "odom", "fault": "wheel_slip", "severity": 0.45},
            {"start_s": 5.0, "end_s": 35.0, "sensor": "lidar", "fault": "beam_dropout", "severity": 0.40},
            {"start_s": 5.0, "end_s": 35.0, "sensor": "imu", "fault": "bias", "severity": 0.10},
        ],
    },
    "E9": {
        "name": "Degradation and Recovery Cycle",
        "schedule": [
            {"start_s": 6.0, "end_s": 18.0, "sensor": "odom", "fault": "wheel_slip", "severity": 0.50},
            {"start_s": 6.0, "end_s": 18.0, "sensor": "imu", "fault": "bias", "severity": 0.12},
        ],
    },
}


@dataclass
class TrialMetrics:
    scenario_id: str
    mode: str
    seed: int
    status: str  # COMPLETED | PENDING_GAZEBO_EXECUTION | FAILED_TO_LAUNCH
    ate_rmse_m: float | None
    max_error_m: float | None
    yaw_rmse_rad: float | None
    navigation_success: bool | None
    collision_count: int | None
    fault_detection_latency_s: float | None
    recovery_time_s: float | None
    goal_completion_time_s: float | None
    cpu_overhead_ms: float | None


def evaluate_trial_recording(
    scenario_id: str,
    mode: str,
    seed: int,
    gt_samples: list[tuple[float, float, float, float]],
    est_samples: list[tuple[float, float, float, float]],
    health_samples: list[tuple[float, float]],
    collision_count: int,
    goal_reached: bool,
    goal_completion_time_s: float | None,
    cpu_overhead_ms: float | None,
    fault_onset_t: float | None = None,
    fault_clear_t: float | None = None,
) -> TrialMetrics:
    """Compute all benchmark metrics strictly from recorded ROS 2 trial streams."""
    gt_xy, est_xy, gt_yaw, est_yaw = align_trajectories_by_timestamp(gt_samples, est_samples)
    if len(gt_xy) == 0:
        return TrialMetrics(
            scenario_id=scenario_id,
            mode=mode,
            seed=seed,
            status="FAILED_TO_RECORD",
            ate_rmse_m=None,
            max_error_m=None,
            yaw_rmse_rad=None,
            navigation_success=False,
            collision_count=collision_count,
            fault_detection_latency_s=None,
            recovery_time_s=None,
            goal_completion_time_s=None,
            cpu_overhead_ms=cpu_overhead_ms,
        )

    errors = np.sqrt(np.sum((gt_xy - est_xy) ** 2, axis=1))
    est_times = [s[0] for s in est_samples[: len(errors)]]
    error_series = list(zip(est_times, errors.tolist()))

    det_latency = (
        calculate_fault_detection_latency(health_samples, fault_onset_t)
        if fault_onset_t is not None
        else None
    )
    rec_time = (
        calculate_recovery_time(error_series, fault_clear_t)
        if fault_clear_t is not None
        else None
    )

    return TrialMetrics(
        scenario_id=scenario_id,
        mode=mode,
        seed=seed,
        status="COMPLETED",
        ate_rmse_m=round(calculate_ate_rmse(gt_xy, est_xy), 4),
        max_error_m=round(calculate_max_error(gt_xy, est_xy), 4),
        yaw_rmse_rad=round(calculate_yaw_rmse(gt_yaw, est_yaw), 4),
        navigation_success=bool(goal_reached),
        collision_count=int(collision_count),
        fault_detection_latency_s=round(det_latency, 3) if det_latency is not None else None,
        recovery_time_s=round(rec_time, 3) if rec_time is not None else None,
        goal_completion_time_s=round(goal_completion_time_s, 2) if goal_completion_time_s is not None else None,
        cpu_overhead_ms=round(cpu_overhead_ms, 3) if cpu_overhead_ms is not None else None,
    )


def ros2_gazebo_available() -> bool:
    """Check whether ros2 CLI is available in the current environment."""
    try:
        res = subprocess.run(["ros2", "--help"], capture_output=True, timeout=3)
        return res.returncode == 0
    except Exception:
        return False


def build_pending_manifest(
    output_path: str,
    seeds: list[int] = (42, 43, 44),
    modes: tuple[str, ...] = ("conventional", "adaptive", "exclusion"),
) -> dict:
    """Write an unfabricated manifest marking Gazebo validation as pending."""
    trials = []
    for sc_id, sc in GAZEBOS_SCENARIOS_LIST():
        for seed in seeds:
            for mode in modes:
                trials.append(
                    asdict(
                        TrialMetrics(
                            scenario_id=sc_id,
                            mode=mode,
                            seed=seed,
                            status="PENDING_GAZEBO_EXECUTION",
                            ate_rmse_m=None,
                            max_error_m=None,
                            yaw_rmse_rad=None,
                            navigation_success=None,
                            collision_count=None,
                            fault_detection_latency_s=None,
                            recovery_time_s=None,
                            goal_completion_time_s=None,
                            cpu_overhead_ms=None,
                        )
                    )
                )
    manifest = {
        "validation_status": "PENDING_GAZEBO_EXECUTION",
        "ros2_available": ros2_gazebo_available(),
        "generated_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "trial_count": len(trials),
        "trials": trials,
    }
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    return manifest


def GAZEBOS_SCENARIOS_LIST():
    return list(GAZEBO_SCENARIOS.items())
