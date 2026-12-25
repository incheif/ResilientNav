import math
import sys
from pathlib import Path
import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ros2_ws/src/resilientnav_experiments"))

from resilientnav_experiments.metrics import (
    align_trajectories_by_timestamp,
    calculate_ate_rmse,
    calculate_fault_detection_latency,
    calculate_max_error,
    calculate_path_length,
    calculate_recovery_time,
    calculate_yaw_rmse,
)
from resilientnav_experiments.gazebo_harness import evaluate_trial_recording


def test_metrics_calculation_perfect_match():
    gt = np.array([[0.0, 0.0], [1.0, 0.0], [2.0, 0.0]])
    est = np.array([[0.0, 0.0], [1.0, 0.0], [2.0, 0.0]])

    assert calculate_ate_rmse(gt, est) == 0.0
    assert calculate_max_error(gt, est) == 0.0
    assert pytest.approx(calculate_path_length(gt)) == 2.0


def test_metrics_with_known_offset():
    gt = np.array([[0.0, 0.0], [1.0, 0.0]])
    est = np.array([[0.0, 0.3], [1.0, 0.3]])

    assert pytest.approx(calculate_ate_rmse(gt, est)) == 0.3
    assert pytest.approx(calculate_max_error(gt, est)) == 0.3


def test_yaw_rmse_wrapping():
    gt_yaw = np.array([math.pi - 0.05])
    est_yaw = np.array([-math.pi + 0.05])
    err = calculate_yaw_rmse(gt_yaw, est_yaw)
    assert pytest.approx(err, abs=1e-4) == 0.1


def test_timestamp_alignment_and_latency_metrics():
    gt = [(0.0, 0.0, 0.0, 0.0), (1.0, 1.0, 0.0, 0.0), (2.0, 2.0, 0.0, 0.0)]
    est = [(0.02, 0.0, 0.1, 0.0), (1.01, 1.0, 0.3, 0.0), (2.01, 2.0, 0.1, 0.0)]
    gt_xy, est_xy, _, _ = align_trajectories_by_timestamp(gt, est, max_dt=0.05)
    assert len(gt_xy) == 3
    assert pytest.approx(calculate_max_error(gt_xy, est_xy), abs=1e-4) == 0.3

    health = [(0.5, 0.95), (5.0, 0.92), (5.4, 0.72)]
    assert pytest.approx(calculate_fault_detection_latency(health, fault_onset_t=5.0), abs=1e-6) == 0.4

    err_series = [(5.0, 0.4), (10.0, 0.25), (12.5, 0.12)]
    assert pytest.approx(calculate_recovery_time(err_series, fault_clear_t=10.0), abs=1e-6) == 2.5


def test_evaluate_trial_recording_reports_failure_honestly():
    gt = [(0.0, 0.0, 0.0, 0.0), (1.0, 1.0, 0.0, 0.0)]
    est = [(0.0, 0.0, 0.0, 0.0), (1.0, 1.0, 0.8, 0.4)]
    metrics = evaluate_trial_recording(
        scenario_id="E7",
        mode="adaptive",
        seed=42,
        gt_samples=gt,
        est_samples=est,
        health_samples=[(0.0, 1.0), (0.5, 0.1)],
        collision_count=2,
        goal_reached=False,
        goal_completion_time_s=None,
        cpu_overhead_ms=1.8,
        fault_onset_t=0.2,
    )
    assert metrics.status == "COMPLETED"
    assert metrics.navigation_success is False
    assert metrics.collision_count == 2
    assert metrics.max_error_m == pytest.approx(0.8, abs=1e-3)
