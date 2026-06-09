import json
import os

import anthropic
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from models import AnalysisResponse
from parser import extract_text_from_pdf, strip_sections, truncate_text
from prompts import build_prompt

load_dotenv()

app = FastAPI(title="PaperLadder API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VALID_TIERS = {"T0", "T1", "T2", "T3", "T4", "T5"}
VALID_ROLES = {"Student", "Instructor"}
MAX_FILE_BYTES = 20 * 1024 * 1024  # 20 MB
MIN_TEXT_CHARS = 200
MAX_WORDS = 30000


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalysisResponse)
async def analyze(
    file: UploadFile = File(...),
    tier: str = Form(...),
    role: str = Form(...),
):
    # --- Validate file type ---
    filename = file.filename or ""
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    # --- Validate tier & role ---
    if tier not in VALID_TIERS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid tier. Must be one of: {', '.join(sorted(VALID_TIERS))}",
        )
    if role not in VALID_ROLES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid role. Must be one of: {', '.join(sorted(VALID_ROLES))}",
        )

    # --- Read file ---
    content = await file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Max size is 20MB.")

    # --- Extract text ---
    try:
        raw_text = extract_text_from_pdf(content)
    except Exception:
        raise HTTPException(status_code=422, detail="Could not read PDF. The file may be corrupted.")

    if len(raw_text.strip()) < MIN_TEXT_CHARS:
        raise HTTPException(
            status_code=422,
            detail="This PDF appears to be a scanned image. Please upload a text-based PDF.",
        )

    # --- Strip non-essential sections ---
    cleaned_text, sections_used, sections_skipped = strip_sections(raw_text)

    # --- Truncate if too long ---
    long_paper = False
    if len(cleaned_text.split()) > MAX_WORDS:
        cleaned_text = truncate_text(cleaned_text, MAX_WORDS)
        long_paper = True

    # --- Call Claude ---
    try:
        result = call_claude(cleaned_text, tier)
    except Exception:
        raise HTTPException(status_code=503, detail="Analysis failed. Please try again.")

    # --- Merge metadata ---
    result["sections_used"] = sections_used
    result["sections_skipped"] = sections_skipped
    result["tier_applied"] = tier
    result["long_paper"] = long_paper

    return AnalysisResponse(**result)


def call_claude(paper_text: str, tier: str) -> dict:
    client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    system_prompt, user_message = build_prompt(paper_text, tier)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = response.content[0].text.strip()

    # Strip markdown fences if Claude wraps the JSON
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    return json.loads(raw)
