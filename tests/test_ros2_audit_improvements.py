import math
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ros2_ws/src/resilientnav_adaptive_fusion"))
sys.path.insert(0, str(ROOT / "ros2_ws/src/resilientnav_experiments"))
sys.path.insert(0, str(ROOT / "ros2_ws/src/resilientnav_fault_injection"))

from resilientnav_adaptive_fusion.covariance_adapter import CovarianceAdapter


def test_covariance_adapter_preserves_rep145_unavailable_sentinel():
    adapter = CovarianceAdapter()
    cov = [-1.0] + [0.0] * 8
    out = adapter.adapt_covariance_array(cov, 50.0)
    assert out[0] == -1.0
    assert out == cov


def test_covariance_adapter_floors_zero_diagonal_entries():
    adapter = CovarianceAdapter(nominal_diag_floor=1e-4)
    cov = [0.0] * 9
    out = adapter.adapt_covariance_array(cov, 10.0)
    assert out[0] == pytest.approx(1e-3)
    assert out[4] == pytest.approx(1e-3)
    assert out[8] == pytest.approx(1e-3)
    assert out[1] == 0.0


def test_covariance_adapter_distinguishes_adaptive_and_exclusion():
    adapter = CovarianceAdapter(min_health_thresh=0.20)
    assert adapter.compute_inflation_factor(0.10, mode="conventional") == 1.0
    assert adapter.compute_inflation_factor(0.10, mode="adaptive") == 1e6
    assert math.isinf(adapter.compute_inflation_factor(0.10, mode="exclusion"))


def test_ekf_configs_wire_adaptive_and_conventional_topics():
    nav_cfg = ROOT / "ros2_ws/src/resilientnav_navigation/config"
    conv_text = (nav_cfg / "ekf_conventional.yaml").read_text(encoding="utf-8")
    adapt_text = (nav_cfg / "ekf_adaptive.yaml").read_text(encoding="utf-8")
    excl_text = (nav_cfg / "ekf_exclusion.yaml").read_text(encoding="utf-8")

    assert "odom0: /odom" in conv_text
    assert "imu0: /imu/data" in conv_text
    assert "odom0: /odom_adaptive" in adapt_text
    assert "imu0: /imu/data_adaptive" in adapt_text
    assert "odom0: /odom_adaptive" in excl_text
