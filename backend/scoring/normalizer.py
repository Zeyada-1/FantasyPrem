"""Min-max normalization for player stats within a position group."""
"""  """
import numpy as np


def min_max_normalize(values: list[float]) -> list[float]:
    """Normalize a list of values to [0, 1] range using min-max scaling.

    If all values are equal, returns 0.5 for all (avoids division by zero).
    """
    if not values:
        return []

    arr = np.array(values, dtype=float)
    min_val = arr.min()
    max_val = arr.max()

    if max_val == min_val:
        return [0.5] * len(values)

    return ((arr - min_val) / (max_val - min_val)).tolist()


def normalize_inverse(values: list[float]) -> list[float]:
    """Inverse normalization — higher raw values get lower normalized scores.

    Used for negative metrics like yellow cards, red cards, fouls.
    """
    if not values:
        return []

    normalized = min_max_normalize(values)
    return [1.0 - v for v in normalized]
