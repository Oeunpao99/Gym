"""Hour balances. A null balance means unlimited; a negative one is time owed."""

from __future__ import annotations

LOW_MINUTES = 5 * 60


def has_hours(minutes_left: int | None) -> bool:
    return minutes_left is None or minutes_left > 0


def hours_status(minutes_left: int | None) -> str:
    if not has_hours(minutes_left):
        return "No hours"
    if minutes_left is not None and minutes_left <= LOW_MINUTES:
        return "Low hours"
    return "Active"
