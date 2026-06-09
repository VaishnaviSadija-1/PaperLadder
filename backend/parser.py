import io
import re
import pdfplumber

SKIP_SECTION_KEYWORDS = {
    "references", "bibliography", "acknowledgements", "acknowledgments",
    "appendix", "appendices", "author contributions", "conflict of interest",
    "conflicts of interest", "funding", "data availability", "supplementary",
    "supplemental", "author bios", "about the authors", "author information",
    "competing interests", "ethics statement",
}

KEEP_SECTION_KEYWORDS = {
    "abstract", "introduction", "background", "related work", "methodology",
    "methods", "model", "architecture", "approach", "experiments", "evaluation",
    "results", "discussion", "conclusion", "conclusions", "future work",
    "limitations", "analysis", "training", "implementation",
}


def extract_text_from_pdf(content: bytes) -> str:
    text_parts: list[str] = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)
    return "\n".join(text_parts)


def _is_section_heading(line: str) -> bool:
    stripped = line.strip()
    if not stripped or len(stripped) < 3 or len(stripped) > 80:
        return False
    if stripped.endswith(","):
        return False
    # Numbered heading: "1. Introduction" or "2 Methods"
    if re.match(r"^\d+(\.\d+)?\s+\w", stripped):
        return True
    # All-caps short heading
    if stripped.isupper() and 2 <= len(stripped.split()) <= 6:
        return True
    # Matches a known section name exactly (case-insensitive)
    lower = stripped.lower().rstrip(".")
    if lower in SKIP_SECTION_KEYWORDS or lower in KEEP_SECTION_KEYWORDS:
        return True
    return False


def _classify_heading(line: str) -> str:
    """Return 'skip', 'keep', or 'unknown' for a detected heading line."""
    lower = line.strip().lower().rstrip(".")
    # Strip leading numbers: "1. references" → "references"
    lower = re.sub(r"^\d+(\.\d+)?\s+", "", lower)
    for kw in SKIP_SECTION_KEYWORDS:
        if kw in lower:
            return "skip"
    return "keep"


def strip_sections(text: str) -> tuple[str, list[str], list[str]]:
    """Remove skip-listed sections. Returns (cleaned_text, sections_used, sections_skipped)."""
    lines = text.split("\n")
    current_skip = False
    kept_lines: list[str] = []
    sections_used: list[str] = []
    sections_skipped: list[str] = []

    for line in lines:
        stripped = line.strip()
        if _is_section_heading(stripped):
            classification = _classify_heading(stripped)
            title = stripped.title()
            if classification == "skip":
                current_skip = True
                if title not in sections_skipped:
                    sections_skipped.append(title)
            else:
                current_skip = False
                if title not in sections_used:
                    sections_used.append(title)

        if not current_skip:
            kept_lines.append(line)

    if not sections_used:
        sections_used = ["Full Paper"]

    return "\n".join(kept_lines), sections_used, sections_skipped


def truncate_text(text: str, max_words: int = 30000) -> str:
    words = text.split()
    if len(words) <= max_words:
        return text
    return " ".join(words[:max_words])
