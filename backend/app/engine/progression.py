"""Seven-level business progression evaluator.

Progression is intentionally multi-factor — cash alone never unlocks a level.
Checks net worth, reputation, completed missions, and healthy debt ratio.
"""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal

from app.engine.finance import D, ZERO


@dataclass(frozen=True)
class LevelRequirement:
    level: int
    slug: str
    required_net_worth: Decimal
    required_reputation: int
    required_missions: int
    max_debt_ratio: Decimal


def evaluate_progression(
    current_level: int,
    net_worth: Decimal,
    total_assets: Decimal,
    total_liabilities: Decimal,
    reputation: int,
    completed_missions: int,
    levels: list[LevelRequirement],
) -> dict:
    """Return eligible level, progress percentages, and exact blocking reasons."""
    sorted_levels = sorted(levels, key=lambda l: l.level)
    debt_ratio = (
        D(total_liabilities / total_assets) if total_assets > ZERO else ZERO
    )

    next_level_req = next((l for l in sorted_levels if l.level == current_level + 1), None)
    if next_level_req is None:
        return {
            "current_level": current_level,
            "next_level": None,
            "can_level_up": False,
            "debt_ratio": str(debt_ratio),
            "progress_pct": 100,
            "blockers": [],
        }

    blockers: list[str] = []
    if D(net_worth) < D(next_level_req.required_net_worth):
        blockers.append("need_net_worth")
    if reputation < next_level_req.required_reputation:
        blockers.append("need_reputation")
    if completed_missions < next_level_req.required_missions:
        blockers.append("need_missions")
    if debt_ratio > D(next_level_req.max_debt_ratio):
        blockers.append("debt_ratio_too_high")

    nw_pct = min(
        100,
        int((D(net_worth) / D(next_level_req.required_net_worth)) * 100)
        if next_level_req.required_net_worth > ZERO
        else 100,
    )
    rep_pct = min(
        100,
        int((reputation / next_level_req.required_reputation) * 100)
        if next_level_req.required_reputation > 0
        else 100,
    )
    mis_pct = min(
        100,
        int((completed_missions / next_level_req.required_missions) * 100)
        if next_level_req.required_missions > 0
        else 100,
    )
    overall_pct = max(0, int((nw_pct + rep_pct + mis_pct) / 3))

    return {
        "current_level": current_level,
        "next_level": next_level_req.level,
        "next_level_slug": next_level_req.slug,
        "can_level_up": len(blockers) == 0,
        "debt_ratio": str(debt_ratio),
        "progress_pct": overall_pct,
        "requirements": {
            "net_worth": {"current": str(D(net_worth)), "target": str(D(next_level_req.required_net_worth)), "pct": nw_pct},
            "reputation": {"current": reputation, "target": next_level_req.required_reputation, "pct": rep_pct},
            "missions": {"current": completed_missions, "target": next_level_req.required_missions, "pct": mis_pct},
            "max_debt_ratio": {"current": str(debt_ratio), "limit": str(D(next_level_req.max_debt_ratio))},
        },
        "blockers": blockers,
    }
