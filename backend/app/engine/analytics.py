"""Educational skill analytics tracker.

Rewards thoughtful decisions, math accuracy, negotiation, and learning from mistakes.
"""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.db.models import LearningAssessment

DEFAULT_SKILLS = [
    "mathematics",
    "financial_awareness",
    "logical_reasoning",
    "decision_making",
    "negotiation",
    "communication",
    "planning",
    "problem_solving",
    "creativity",
    "leadership",
    "risk_awareness",
]


def ensure_player_skills(db: Session, player_id: str) -> list[LearningAssessment]:
    existing = {
        row.skill_name: row
        for row in db.query(LearningAssessment)
        .filter(LearningAssessment.player_id == player_id)
        .all()
    }
    created: list[LearningAssessment] = []
    for skill in DEFAULT_SKILLS:
        if skill not in existing:
            row = LearningAssessment(
                player_id=player_id,
                skill_name=skill,
                score=45,
                events_count=0,
                mistakes_corrected=0,
            )
            db.add(row)
            existing[skill] = row
            created.append(row)
    if created:
        db.flush()
    return list(existing.values())


def record_skill_event(
    db: Session,
    player_id: str,
    skill_name: str,
    delta: int,
    corrected_mistake: bool = False,
) -> LearningAssessment:
    row = (
        db.query(LearningAssessment)
        .filter(
            LearningAssessment.player_id == player_id,
            LearningAssessment.skill_name == skill_name,
        )
        .first()
    )
    if row is None:
        row = LearningAssessment(
            player_id=player_id,
            skill_name=skill_name,
            score=45,
            events_count=0,
            mistakes_corrected=0,
        )
        db.add(row)
    row.score = max(0, min(100, row.score + delta))
    row.events_count += 1
    if corrected_mistake:
        row.mistakes_corrected += 1
    db.flush()
    return row
