import numpy as np


class CovarianceAdapter:
    """Scales 3x3 or 6x6 ROS covariance matrices based on sensor health."""

    def __init__(
        self,
        alpha: float = 50.0,
        beta: float = 2.0,
        min_health_thresh: float = 0.20,
        nominal_diag_floor: float = 1e-4,
    ):
        self.alpha = alpha
        self.beta = beta
        self.min_health_thresh = min_health_thresh
        self.nominal_diag_floor = nominal_diag_floor

    def compute_inflation_factor(self, health_score: float, mode: str = "adaptive") -> float:
        """
        Compute scalar covariance inflation factor.
        - 'conventional': always 1.0 (fixed covariance)
        - 'exclusion': 1.0 when healthy/degraded, inf (reject message) below min_health_thresh
        - 'adaptive': smooth polynomial inflation; 1e6 penalty below min_health_thresh
        """
        if mode == "conventional":
            return 1.0

        h = float(np.clip(health_score, 0.0, 1.0))

        if mode == "exclusion":
            if h < self.min_health_thresh:
                return float("inf")
            return 1.0

        if h < self.min_health_thresh:
            return 1e6

        degradation = 1.0 - h
        return float(1.0 + self.alpha * (degradation ** self.beta))

    def adapt_covariance_array(self, cov_array: list, factor: float) -> list:
        """
        Scale a flattened 3x3 (len 9) or 6x6 (len 36) covariance matrix while:
        - Preserving REP-145 unavailable field sentinel (cov[0] < 0).
        - Flooring zero diagonal entries before scaling so inflation has effect.
        - Preserving symmetry and positive semi-definiteness.
        """
        if not cov_array:
            return []

        adapted = list(cov_array)
        if adapted[0] < 0.0:
            # REP-145: first element < 0 signals that this measurement field is unavailable
            return adapted

        if factor == 1.0:
            return adapted

        n = len(adapted)
        dim = int(round(n ** 0.5))
        if dim * dim == n:
            for i in range(dim):
                idx = i * dim + i
                if adapted[idx] <= 0.0:
                    adapted[idx] = self.nominal_diag_floor

        return [float(val) * factor for val in adapted]
