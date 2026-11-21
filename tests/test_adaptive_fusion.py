import math
import numpy as np
import pytest

from resilientnav_adaptive_fusion.covariance_adapter import CovarianceAdapter

def test_conventional_mode_invariance():
    adapter = CovarianceAdapter(alpha=50.0, beta=2.0)
    # Conventional mode should always preserve nominal covariance factor = 1.0
    for h in [1.0, 0.8, 0.5, 0.1, 0.0]:
        assert adapter.compute_inflation_factor(h, mode="conventional") == 1.0

def test_adaptive_scaling_monotonicity():
    adapter = CovarianceAdapter(alpha=50.0, beta=2.0, min_health_thresh=0.20)

    f_10 = adapter.compute_inflation_factor(1.0, mode="adaptive")
    f_08 = adapter.compute_inflation_factor(0.8, mode="adaptive")
    f_05 = adapter.compute_inflation_factor(0.5, mode="adaptive")
    f_01 = adapter.compute_inflation_factor(0.1, mode="adaptive")

    assert f_10 == 1.0
    # As health decreases, covariance inflation increases
    assert 1.0 < f_08 < f_05
    assert f_01 == 1e6

def test_exclusion_mode():
    adapter = CovarianceAdapter(min_health_thresh=0.20)
    assert adapter.compute_inflation_factor(0.8, mode="exclusion") == 1.0
    assert math.isinf(adapter.compute_inflation_factor(0.1, mode="exclusion"))

def test_positive_semi_definiteness_preservation():
    adapter = CovarianceAdapter()

    # Create a valid symmetric positive semi-definite 3x3 covariance matrix
    A = np.array([
        [0.05, 0.01, 0.00],
        [0.01, 0.05, 0.00],
        [0.00, 0.00, 0.02]
    ])
    eigenvals_orig = np.linalg.eigvals(A)
    assert all(e >= 0 for e in eigenvals_orig)

    factor = adapter.compute_inflation_factor(0.6, mode="adaptive")
    adapted_flat = adapter.adapt_covariance_array(A.flatten().tolist(), factor)
    adapted_matrix = np.array(adapted_flat).reshape((3, 3))

    # Verify symmetry
    assert np.allclose(adapted_matrix, adapted_matrix.T)

    # Verify positive semi-definiteness
    eigenvals_adapted = np.linalg.eigvals(adapted_matrix)
    assert all(e >= 0 for e in eigenvals_adapted)
    # Scaled eigenvalues should match factor * orig
    assert np.allclose(eigenvals_adapted, factor * eigenvals_orig)
