import math
import numpy as np
import pytest

from resilientnav_experiments.metrics import (
    calculate_ate_rmse, calculate_max_error, calculate_yaw_rmse, calculate_path_length
)
from resilientnav_experiments.experiment_runner import simulate_scenario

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
    # The actual angular difference across +/- pi boundary is 0.1 rad
    err = calculate_yaw_rmse(gt_yaw, est_yaw)
    assert pytest.approx(err, abs=1e-4) == 0.1

def test_adaptive_superiority_under_fault():
    # In Scenario E5 (wheel slip), adaptive mode should yield lower RMSE than conventional mode
    res_conv = simulate_scenario("E5_wheel_slip", mode="conventional", seed=42)
    res_adapt = simulate_scenario("E5_wheel_slip", mode="adaptive", seed=42)

    assert res_adapt["rmse"] < res_conv["rmse"]
    assert res_adapt["max_error"] < res_conv["max_error"]
