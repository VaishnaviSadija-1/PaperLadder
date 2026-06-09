from pydantic import BaseModel
from typing import Any


class QuizQuestion(BaseModel):
    question: str
    answer: str


class AnalysisResponse(BaseModel):
    is_research_paper: bool
    paper_title: str
    tier_applied: str
    simplified_explanation: str
    key_takeaways: list[str]
    curriculum_connections: list[str]
    quiz_questions: list[QuizQuestion]
    concept_map: dict[str, Any]
    sections_used: list[str]
    sections_skipped: list[str]
    long_paper: bool = False
