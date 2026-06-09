"""
Automated tests for PaperLadder API — covers all 7 spec test cases.
TC-01  Happy path: student analyzes paper at their tier
TC-02  Happy path: instructor toggles tiers
TC-03  Failure: non-PDF file upload
TC-04  Failure: scanned image PDF (text < 200 chars)
TC-05  Edge: long paper with appendices → long_paper flag + skipped sections
TC-06  Edge: non-research document → is_research_paper: false
TC-07  Failure: API error → 503 with retry message
"""

import sys
import os

# Ensure backend package is importable when pytest is run from backend/
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

# ---------------------------------------------------------------------------
# Shared fixtures
# ---------------------------------------------------------------------------

FAKE_PDF_BYTES = b"%PDF-1.4 fake-content-for-tests"

SAMPLE_PAPER_TEXT = """Abstract
This paper introduces a new neural network architecture called Transformer that relies
entirely on attention mechanisms, dispensing with recurrence and convolutions entirely.

1. Introduction
Recent advances in sequence modeling have relied on recurrent neural networks such as
LSTM and gated recurrent neural networks. The Transformer model achieves new state of
the art results on machine translation tasks.

2. Model Architecture
The Transformer follows an encoder-decoder structure. The encoder maps an input sequence
of symbol representations to a sequence of continuous representations. The decoder then
generates an output sequence of symbols one element at a time.

3. Results
On the WMT 2014 English-to-German translation task, the Transformer achieves 28.4 BLEU,
outperforming all previously published models.

4. Conclusion
We have presented the Transformer, the first sequence transduction model based entirely
on attention, replacing the recurrent layers used in encoder-decoder architectures.
"""

SAMPLE_CLAUDE_RESPONSE = {
    "is_research_paper": True,
    "paper_title": "Attention Is All You Need",
    "simplified_explanation": (
        "This paper introduces the Transformer, a new model that uses attention mechanisms "
        "to process language. Unlike older models that read words one at a time, the "
        "Transformer reads all words simultaneously, making it faster and more accurate."
    ),
    "key_takeaways": [
        "Transformers process all words in parallel, not sequentially",
        "Attention mechanism determines word importance relationships",
        "Outperforms RNNs on translation tasks",
        "Encoder reads input; Decoder produces output",
    ],
    "curriculum_connections": [
        "This extends gradient descent concepts from your T2 ML capstone",
        "Uses matrix operations similar to NumPy work you did in T1",
    ],
    "quiz_questions": [
        {
            "question": "What is the main innovation of the Transformer?",
            "answer": "Using attention instead of recurrence to process sequences in parallel.",
        },
        {
            "question": "Name the two main components of the Transformer.",
            "answer": "The Encoder and the Decoder.",
        },
        {
            "question": "What problem with RNNs does the Transformer solve?",
            "answer": "Sequential processing and difficulty with long-range dependencies.",
        },
    ],
    "concept_map": {
        "root": "Transformer",
        "children": [
            {"label": "Attention Mechanism", "children": []},
            {"label": "Encoder", "children": []},
            {"label": "Decoder", "children": []},
        ],
    },
}


# ---------------------------------------------------------------------------
# TC-01: Happy path — student analyzes a paper at their tier
# ---------------------------------------------------------------------------

def test_tc01_happy_path_student():
    """All 5 output sections populated; tier_applied matches request; no errors."""
    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT), \
         patch("main.call_claude", return_value=dict(SAMPLE_CLAUDE_RESPONSE)):

        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Student"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 200, response.text
    data = response.json()

    # Tier correctly applied
    assert data["tier_applied"] == "T2"

    # All 5 core sections present and non-empty
    assert data["simplified_explanation"] != ""
    assert len(data["key_takeaways"]) >= 3
    assert len(data["curriculum_connections"]) >= 1
    assert len(data["quiz_questions"]) == 3
    assert "root" in data["concept_map"]

    # Metadata present
    assert isinstance(data["sections_used"], list)
    assert isinstance(data["sections_skipped"], list)
    assert data["is_research_paper"] is True


# ---------------------------------------------------------------------------
# TC-02: Happy path — instructor toggles tiers
# ---------------------------------------------------------------------------

def test_tc02_instructor_tier_toggle():
    """Same paper analyzed at T1 and T5 both succeed; tier_applied reflects each request."""

    def mock_claude(text: str, tier: str) -> dict:
        resp = dict(SAMPLE_CLAUDE_RESPONSE)
        resp["simplified_explanation"] = f"Explanation calibrated for {tier}"
        return resp

    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT), \
         patch("main.call_claude", side_effect=mock_claude):

        r_t1 = client.post(
            "/analyze",
            data={"tier": "T1", "role": "Instructor"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )
        r_t5 = client.post(
            "/analyze",
            data={"tier": "T5", "role": "Instructor"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert r_t1.status_code == 200, r_t1.text
    assert r_t5.status_code == 200, r_t5.text

    d1 = r_t1.json()
    d5 = r_t5.json()

    assert d1["tier_applied"] == "T1"
    assert d5["tier_applied"] == "T5"
    # Explanations should differ between tiers
    assert d1["simplified_explanation"] != d5["simplified_explanation"]


# ---------------------------------------------------------------------------
# TC-03: Failure — non-PDF file upload
# ---------------------------------------------------------------------------

def test_tc03_non_pdf_upload():
    """Non-.pdf extension is rejected with HTTP 400 before any API call."""
    with patch("main.extract_text_from_pdf") as mock_extract, \
         patch("main.call_claude") as mock_claude:

        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Student"},
            files={"file": ("document.docx", b"Word file content", "application/octet-stream")},
        )

        # Neither pdfplumber nor Claude should be called
        mock_extract.assert_not_called()
        mock_claude.assert_not_called()

    assert response.status_code == 400
    assert "PDF" in response.json()["detail"]


def test_tc03_txt_file_upload():
    """Plain .txt file also rejected."""
    response = client.post(
        "/analyze",
        data={"tier": "T2", "role": "Student"},
        files={"file": ("notes.txt", b"Some plain text", "text/plain")},
    )
    assert response.status_code == 400
    assert "PDF" in response.json()["detail"]


# ---------------------------------------------------------------------------
# TC-04: Failure — scanned image PDF (no embedded text)
# ---------------------------------------------------------------------------

def test_tc04_scanned_pdf():
    """PDFs whose text extraction yields < 200 chars return HTTP 422 with clear message."""
    with patch("main.extract_text_from_pdf", return_value="   "):
        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Student"},
            files={"file": ("scan.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 422
    detail = response.json()["detail"].lower()
    assert "scanned" in detail or "image" in detail


def test_tc04_scanned_pdf_short_text():
    """Text with only 50 chars (< 200 threshold) is also rejected."""
    with patch("main.extract_text_from_pdf", return_value="x" * 50):
        response = client.post(
            "/analyze",
            data={"tier": "T1", "role": "Student"},
            files={"file": ("scan2.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 422


# ---------------------------------------------------------------------------
# TC-05: Edge — long paper with appendices
# ---------------------------------------------------------------------------

def test_tc05_long_paper_with_appendices():
    """Papers > 30000 words set long_paper=True; appendix sections appear in sections_skipped."""
    # Build text with >30000 words of main content + appendix
    filler = ("This sentence contains important research methodology findings. " * 600 + "\n") * 90
    long_text = SAMPLE_PAPER_TEXT + "\n" + filler + "\nAppendix\nDetailed proofs go here.\n"

    with patch("main.extract_text_from_pdf", return_value=long_text), \
         patch("main.call_claude", return_value=dict(SAMPLE_CLAUDE_RESPONSE)):

        response = client.post(
            "/analyze",
            data={"tier": "T3", "role": "Student"},
            files={"file": ("longpaper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 200, response.text
    data = response.json()

    assert data["long_paper"] is True
    skipped_lower = [s.lower() for s in data["sections_skipped"]]
    assert any("appendix" in s for s in skipped_lower), (
        f"Expected 'appendix' in sections_skipped, got: {data['sections_skipped']}"
    )


# ---------------------------------------------------------------------------
# TC-06: Edge — non-research document
# ---------------------------------------------------------------------------

def test_tc06_non_research_document():
    """When Claude returns is_research_paper=False the response still returns HTTP 200."""
    blog_text = (
        "Welcome to my blog! Today I will share my favourite pasta recipes. "
        "First, boil the water. Then add salt. This is a delicious dish. " * 10
    )
    non_research_response = dict(SAMPLE_CLAUDE_RESPONSE)
    non_research_response["is_research_paper"] = False
    non_research_response["paper_title"] = "Unknown Document"

    with patch("main.extract_text_from_pdf", return_value=blog_text), \
         patch("main.call_claude", return_value=non_research_response):

        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Student"},
            files={"file": ("blog.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["is_research_paper"] is False


# ---------------------------------------------------------------------------
# TC-07: Failure — API error / timeout
# ---------------------------------------------------------------------------

def test_tc07_api_failure_returns_503():
    """When call_claude raises any exception the endpoint returns HTTP 503."""
    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT), \
         patch("main.call_claude", side_effect=Exception("Simulated API timeout")):

        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Student"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 503
    detail = response.json()["detail"].lower()
    assert "failed" in detail or "try again" in detail


def test_tc07_api_failure_message_is_user_friendly():
    """503 detail message contains actionable guidance for the user."""
    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT), \
         patch("main.call_claude", side_effect=RuntimeError("network error")):

        response = client.post(
            "/analyze",
            data={"tier": "T4", "role": "Instructor"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )

    assert response.status_code == 503
    assert "try again" in response.json()["detail"].lower()


# ---------------------------------------------------------------------------
# Additional validation tests
# ---------------------------------------------------------------------------

def test_invalid_tier_rejected():
    """Unknown tier string returns HTTP 400."""
    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT):
        response = client.post(
            "/analyze",
            data={"tier": "T9", "role": "Student"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )
    assert response.status_code == 400


def test_invalid_role_rejected():
    """Unknown role string returns HTTP 400."""
    with patch("main.extract_text_from_pdf", return_value=SAMPLE_PAPER_TEXT):
        response = client.post(
            "/analyze",
            data={"tier": "T2", "role": "Admin"},
            files={"file": ("paper.pdf", FAKE_PDF_BYTES, "application/pdf")},
        )
    assert response.status_code == 400


def test_health_endpoint():
    """Health check always returns 200."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
