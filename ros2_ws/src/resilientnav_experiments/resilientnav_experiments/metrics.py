import math
import numpy as np


def calculate_ate_rmse(ground_truth_xy: np.ndarray, estimated_xy: np.ndarray) -> float:
    """Calculate Absolute Trajectory Error Root Mean Square Error (ATE RMSE)."""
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
    diff = (ground_truth_yaw - estimated_yaw + np.pi) % (2.0 * np.pi) - np.pi
    return float(np.sqrt(np.mean(diff ** 2)))


def calculate_path_length(trajectory_xy: np.ndarray) -> float:
    if len(trajectory_xy) < 2:
        return 0.0
    diffs = np.diff(trajectory_xy, axis=0)
    dists = np.sqrt(np.sum(diffs ** 2, axis=1))
    return float(np.sum(dists))


def align_trajectories_by_timestamp(
    gt_samples: list[tuple[float, float, float, float]],
    est_samples: list[tuple[float, float, float, float]],
    max_dt: float = 0.1,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Associate (t, x, y, yaw) ground-truth and estimated samples by nearest timestamp
    within max_dt seconds.
    """
    if not gt_samples or not est_samples:
        empty_xy = np.empty((0, 2), dtype=float)
        empty_y = np.empty((0,), dtype=float)
        return empty_xy, empty_xy, empty_y, empty_y

    gt_t = np.array([s[0] for s in gt_samples], dtype=float)
    gt_xy_list, est_xy_list, gt_yaw_list, est_yaw_list = [], [], [], []

    for t_est, ex, ey, eyaw in est_samples:
        idx = int(np.argmin(np.abs(gt_t - t_est)))
        if abs(gt_t[idx] - t_est) <= max_dt:
            _, gx, gy, gyaw = gt_samples[idx]
            gt_xy_list.append([gx, gy])
            est_xy_list.append([ex, ey])
            gt_yaw_list.append(gyaw)
            est_yaw_list.append(eyaw)

    if not gt_xy_list:
        empty_xy = np.empty((0, 2), dtype=float)
        empty_y = np.empty((0,), dtype=float)
        return empty_xy, empty_xy, empty_y, empty_y

    return (
        np.array(gt_xy_list, dtype=float),
        np.array(est_xy_list, dtype=float),
        np.array(gt_yaw_list, dtype=float),
        np.array(est_yaw_list, dtype=float),
    )


def calculate_fault_detection_latency(
    health_samples: list[tuple[float, float]],
    fault_onset_t: float,
    health_threshold: float = 0.85,
) -> float | None:
    """Return seconds from fault_onset_t until health drops below health_threshold."""
    for t, score in health_samples:
        if t >= fault_onset_t and score < health_threshold:
            return float(t - fault_onset_t)
    return None


def calculate_recovery_time(
    error_samples: list[tuple[float, float]],
    fault_clear_t: float,
    recovery_threshold_m: float = 0.15,
) -> float | None:
    """Return seconds from fault_clear_t until position error settles below recovery_threshold_m."""
    for t, err in error_samples:
        if t >= fault_clear_t and err <= recovery_threshold_m:
            return float(t - fault_clear_t)
    return None
