import numpy as np

class CovarianceAdapter:
    def __init__(self, alpha: float = 50.0, beta: float = 2.0, min_health_thresh: float = 0.20):
        self.alpha = alpha
        self.beta = beta
        self.min_health_thresh = min_health_thresh

    def compute_inflation_factor(self, health_score: float, mode: str = "adaptive") -> float:
        """
        Compute scalar covariance inflation factor based on operational mode and health score.
        """
        if mode == "conventional":
            return 1.0

        h = float(np.clip(health_score, 0.0, 1.0))

        if mode == "exclusion":
            if h < self.min_health_thresh:
                return float('inf')  # Gate out completely
            return 1.0

        # Adaptive Mode: Smooth, bounded polynomial scaling
        if h < self.min_health_thresh:
            return 1e6  # High penalty for failed sensor while maintaining filter operation

        degradation = 1.0 - h
        factor = 1.0 + self.alpha * (degradation ** self.beta)
        return float(factor)

    def adapt_covariance_array(self, cov_array: list, factor: float) -> list:
        """
        Scales covariance while strictly preserving symmetry and positive semi-definiteness.
        """
        if factor == 1.0 or not cov_array:
            return list(cov_array)

        # Ensure elements are scaled uniformly
        adapted = [val * factor for val in cov_array]
        return adapted
