"""Savings goal calculations for SmartSpend AI."""

import math
from typing import Any


def get_goal_progress(goal: dict[str, Any]) -> int:
    """Return goal completion percentage (0 to 100)."""
    target = float(goal.get("targetAmount") or 0)
    saved = float(goal.get("savedAmount") or 0)
    if target <= 0:
        return 0
    return min(100, max(0, round((saved / target) * 100)))


def is_goal_met(goal: dict[str, Any]) -> bool:
    """Return True if savedAmount >= targetAmount (and targetAmount > 0)."""
    target = float(goal.get("targetAmount") or 0)
    saved = float(goal.get("savedAmount") or 0)
    return target > 0 and saved >= target


def get_months_to_goal(goal: dict[str, Any], monthly_contribution: float) -> float:
    """Return integer months remaining, 0 if met, or math.inf if contribution <= 0."""
    if is_goal_met(goal):
        return 0
    if not monthly_contribution or monthly_contribution <= 0:
        return math.inf
    remaining = float(goal["targetAmount"]) - float(goal["savedAmount"])
    return math.ceil(remaining / monthly_contribution)
