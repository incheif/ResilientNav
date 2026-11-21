import math
import numpy as np

def calculate_ate_rmse(ground_truth_xy: np.ndarray, estimated_xy: np.ndarray) -> float:
    """
    Calculate Absolute Trajectory Error Root Mean Square Error (ATE RMSE).
    ground_truth_xy: shape (N, 2)
    estimated_xy: shape (N, 2)
    """
    assert len(ground_truth_xy) == len(estimated_xy)
    if len(ground_truth_xy) == 0:
        return 0.0
    diff = ground_truth_xy - estimated_xy
    sq_dist = np.sum(diff ** 2, axis=1)
    return float(np.sqrt(np.mean(sq_dist)))

def calculate_max_error(ground_truth_xy: np.ndarray, estimated_xy: np.ndarray) -> float:
    if len(ground_truth_xy) == 0:
        return 0.0
    diff = ground_truth_xy - estimated_xy
    dist = np.sqrt(np.sum(diff ** 2, axis=1))
    return float(np.max(dist))

def calculate_yaw_rmse(ground_truth_yaw: np.ndarray, estimated_yaw: np.ndarray) -> float:
    if len(ground_truth_yaw) == 0:
        return 0.0
    # Wrap angles to [-pi, pi]
    diff = (ground_truth_yaw - estimated_yaw + np.pi) % (2.0 * np.pi) - np.pi
    return float(np.sqrt(np.mean(diff ** 2)))

def calculate_path_length(trajectory_xy: np.ndarray) -> float:
    if len(trajectory_xy) < 2:
        return 0.0
    diffs = np.diff(trajectory_xy, axis=0)
    dists = np.sqrt(np.sum(diffs ** 2, axis=1))
    return float(np.sum(dists))
