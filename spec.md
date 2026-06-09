# PaperLadder — Full Product Specification

> AI-powered research paper explainer that adapts to a student's knowledge tier.
> Built as a prototype to demonstrate AI engineering skills for Pexcera.

---

## Table of Contents
1. [What PaperLadder Does](#1-what-paperladder-does)
2. [Users](#2-users)
3. [Inputs — Types & Validation](#3-inputs--types--validation)
4. [Expected Outputs — With Examples](#4-expected-outputs--with-examples)
5. [Edge Cases & How to Handle Each](#5-edge-cases--how-to-handle-each)
6. [Test Cases](#6-test-cases)
7. [Definition of Done](#7-definition-of-done)
8. [Architecture Flow](#8-architecture-flow)
9. [Tools & Libraries — What Each Does](#9-tools--libraries--what-each-does)
10. [Brand & Design](#10-brand--design)

---

## 1. What PaperLadder Does

A student or instructor uploads a research paper (PDF). The app reads their saved tier profile (T0–T5), strips out non-essential sections (appendices, references, author bios), and sends the core content to Claude AI with a detailed tier profile as context. Claude returns a structured explanation — simplified prose, key takeaways, connections to what the student already knows from their Pexcera curriculum, quiz questions, and a concept map.

The result: a T1 student who has never touched ML can read a transformer paper and understand what it means. A T5 student gets a technical breakdown with architecture details and critical analysis.

Instructors get an extra toggle to preview how any paper reads at any tier — so they can assign papers confidently knowing students will be able to follow.

---

## 2. Users

### Student
- Age: 13–18
- Pexcera tier: T0 to T5
- Use case: Assigned or self-selected paper → wants to understand it before a live session or to prepare for a capstone project
- Cannot change their tier once set (locked to profile)

### Instructor
- Age: Adult, Pexcera faculty
- Use case: Preview how a paper reads at different tiers before assigning it; save time explaining foundational concepts in live sessions
- Can toggle between all tiers (T0–T5) on any paper

---

## 3. Inputs — Types & Validation

### 3.1 Onboarding / Profile Creation

| Field       | Type   | Validation Rules                                          |
|-------------|--------|-----------------------------------------------------------|
| Name        | string | Required. Min 2 chars, max 50 chars. Letters and spaces only. |
| Tier        | enum   | Required. One of: T0, T1, T2, T3, T4, T5                 |
| Role        | enum   | Required. One of: Student, Instructor                     |

- Profile stored in browser localStorage (no backend auth for prototype)
- Once saved, name and tier are locked for Students; Instructors can change tier on the fly during analysis

### 3.2 Paper Upload

| Field     | Type   | Validation Rules                                                     |
|-----------|--------|----------------------------------------------------------------------|
| PDF file  | file   | Required. Must be .pdf extension. Max size: 20MB. Must have extractable text (not a scanned image). |

- Only PDF files accepted — no .docx, .txt, .png
- File is not stored permanently — processed in memory and discarded
- If text extraction yields fewer than 200 characters, the file is likely a scanned image PDF → show error

---

## 4. Expected Outputs — With Examples

Every analysis returns a structured JSON object rendered as five distinct sections in the UI.

### 4.1 Output Structure

```json
{
  "is_research_paper": true,
  "paper_title": "Attention Is All You Need",
  "tier_applied": "T2",
  "simplified_explanation": "...",
  "key_takeaways": ["...", "...", "..."],
  "curriculum_connections": ["...", "..."],
  "quiz_questions": [
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." },
    { "question": "...", "answer": "..." }
  ],
  "concept_map": {
    "root": "Transformers",
    "children": [
      { "label": "Self-Attention", "children": [...] },
      { "label": "Encoder-Decoder", "children": [...] }
    ]
  },
  "sections_used": ["Abstract", "Introduction", "Model Architecture", "Results"],
  "sections_skipped": ["References", "Appendix A", "Acknowledgements"]
}
```

### 4.2 Concrete Example — Paper: "Attention Is All You Need", Tier: T2

**Simplified Explanation (excerpt):**
> "You already know that neural networks learn by adjusting weights through gradient descent. This paper introduces a new type of model called a Transformer that doesn't use the sequence-by-sequence approach of older models like RNNs. Instead, it looks at all the words in a sentence at the same time and figures out which words are most important to each other — this is called 'attention'. Think of it like highlighting every word in a sentence and drawing arrows to other words that affect its meaning."

**Key Takeaways:**
- Transformers process all words in parallel, not one at a time — making them much faster to train
- "Attention" is the mechanism that lets the model focus on relevant words
- This paper replaced RNNs as the standard approach for language tasks
- The architecture has two parts: an Encoder (reads input) and a Decoder (generates output)

**Curriculum Connections:**
- "This extends the gradient descent concept you built in your T2 ML capstone"
- "The matrix multiplications here use the same NumPy operations from your T1 Python track"

**Quiz Questions:**
1. Q: What problem with RNNs did the Transformer solve? A: RNNs processed words sequentially, making them slow and bad at long-range dependencies. Transformers process all words at once.
2. Q: In one sentence, what does "attention" mean in this paper? A: Attention is the mechanism that lets the model decide which words to focus on when processing each word.
3. Q: Name the two main components of the Transformer architecture. A: The Encoder and the Decoder.

**Sections Used:** Abstract, Introduction, Model Architecture, Training, Results
**Sections Skipped:** Appendix, References, Acknowledgements

---

## 5. Edge Cases & How to Handle Each

| # | Edge Case | How to Handle |
|---|-----------|---------------|
| 1 | **Uploaded file is not a PDF** | Frontend blocks non-.pdf files at upload. Show: "Only PDF files are supported." |
| 2 | **PDF is a scanned image (no text)** | After extraction, if text < 200 chars, show: "This PDF appears to be a scanned image. Please upload a text-based PDF." |
| 3 | **File exceeds 20MB** | Frontend blocks upload. Show: "File too large. Max size is 20MB." |
| 4 | **Not a research paper** | Claude checks first. If `is_research_paper: false`, show a warning banner: "This doesn't appear to be a research paper. Results may be inaccurate." — but still proceed with analysis. |
| 5 | **Paper is extremely long (80+ pages)** | After extraction, truncate to first 40,000 tokens of core content. Appendices and references are stripped first. Show a note: "Long paper detected — analysis covers core sections only." |
| 6 | **Paper has no clear section headings** | Claude is instructed to still identify and skip boilerplate sections by content pattern, not just heading labels. Falls back gracefully. |
| 7 | **Claude API fails or times out** | Show: "Analysis failed. Please try again." with a retry button. Do not crash the app. |
| 8 | **Student uploads same paper twice** | No deduplication for prototype — just runs again. Each analysis is independent. |
| 9 | **Very short paper (just an abstract)** | Claude analyzes whatever text is available. Output will be shorter but structurally the same. |
| 10 | **Paper in a non-English language** | Claude will attempt to analyze and respond in English regardless. No special handling needed for prototype. |

---

## 6. Test Cases

### TC-01 — Happy Path: Student analyzes a paper at their tier
- **Setup:** Profile: name="Arya", tier=T2, role=Student
- **Action:** Upload "Attention Is All You Need" PDF
- **Expected:** Full output with 5 sections rendered. Explanation uses T2-appropriate language (mentions gradient descent, NumPy). No math notation. Sections used shown. Quiz has 3 questions.
- **Pass criteria:** All 5 sections populated, tier badge shows T2, no errors

### TC-02 — Happy Path: Instructor toggles tiers
- **Setup:** Profile: role=Instructor
- **Action:** Upload same paper, toggle from T2 → T5
- **Expected:** T5 explanation uses transformer equations, architecture depth, critical analysis. T2 uses analogies. Both render correctly.
- **Pass criteria:** Output changes visibly between tiers, no reload required

### TC-03 — Failure: Non-PDF file upload
- **Setup:** Any profile
- **Action:** Attempt to upload a .docx or .png file
- **Expected:** Upload blocked at frontend. Error message shown. API never called.
- **Pass criteria:** Error message visible, no network request made

### TC-04 — Failure: Scanned image PDF
- **Setup:** Any profile
- **Action:** Upload a scanned-only PDF (no embedded text)
- **Expected:** Backend extracts < 200 chars. Returns error. Frontend shows: "This PDF appears to be a scanned image."
- **Pass criteria:** Correct error shown, no partial/broken output

### TC-05 — Edge: Long paper with appendices
- **Setup:** Profile tier=T3
- **Action:** Upload a 70-page paper with 20 pages of appendices
- **Expected:** Sections skipped list includes appendices. Analysis covers core content only. Banner: "Long paper detected."
- **Pass criteria:** Appendix content not in explanation, banner shown

### TC-06 — Edge: Non-research document
- **Setup:** Any profile
- **Action:** Upload a PDF of a blog post or textbook chapter
- **Expected:** `is_research_paper: false`. Warning banner shown. Analysis still runs.
- **Pass criteria:** Warning banner visible, output still renders below it

### TC-07 — Failure: API timeout
- **Setup:** Any profile
- **Action:** Simulate API failure (disconnect internet or mock a timeout)
- **Expected:** Loading spinner stops. Error message: "Analysis failed. Please try again." Retry button visible.
- **Pass criteria:** App does not crash, retry button works

---

## 7. Definition of Done

The prototype is "done" when all of the following are true:

- [ ] Onboarding screen works: name, tier, role saved to localStorage
- [ ] Dashboard shows the user's name and tier badge
- [ ] PDF upload accepts only .pdf, blocks other formats
- [ ] Analysis runs and returns all 5 output sections (no blank sections)
- [ ] Explanation is visibly different between T1 and T4 for the same paper
- [ ] Sections used/skipped are displayed
- [ ] Instructor can toggle tiers and re-run analysis
- [ ] Non-research paper warning banner appears when applicable
- [ ] Scanned PDF error is handled gracefully
- [ ] API failure shows a retry-able error, app does not crash
- [ ] App is deployed on Vercel with a public shareable URL
- [ ] App loads on mobile screen without breaking layout
- [ ] Demo can be recorded end-to-end in under 3 minutes

---

## 8. Architecture Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        USER (Browser)                        │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              NEXT.JS FRONTEND (Vercel)                       │
│                                                              │
│  /onboarding                                                 │
│  ┌────────────────────────────────┐                          │
│  │ Enter name + pick tier + role  │                          │
│  │ → Saved to localStorage        │                          │
│  └────────────────────────────────┘                          │
│                                                              │
│  /dashboard                                                  │
│  ┌────────────────────────────────┐                          │
│  │ Show name + tier badge         │                          │
│  │ Upload PDF button              │                          │
│  │ Past analyses list             │                          │
│  └────────────────────────────────┘                          │
│                                                              │
│  /analyze/[id]                                               │
│  ┌────────────────────────────────┐                          │
│  │ Loading state (spinner)        │                          │
│  │ Render 5 output sections       │                          │
│  │ Concept map visual             │                          │
│  │ Sections used/skipped badge    │                          │
│  └────────────────────────────────┘                          │
└───────────────────────┬─────────────────────────────────────┘
                        │  HTTP POST (multipart/form-data)
                        │  { file: PDF, tier: "T2", role: "Student" }
                        ▼
┌─────────────────────────────────────────────────────────────┐
│              FASTAPI BACKEND (Railway)                       │
│                                                              │
│  POST /analyze                                               │
│  ┌─────────────────────────────────────────────────────┐     │
│  │ Step 1: Receive PDF via multipart upload            │     │
│  │                                                     │     │
│  │ Step 2: pdfplumber                                  │     │
│  │   → Extract all text from PDF pages                 │     │
│  │   → If text < 200 chars → return scanned PDF error  │     │
│  │                                                     │     │
│  │ Step 3: Section Parser (custom logic)               │     │
│  │   → Identify headings via regex patterns            │     │
│  │   → Flag and remove: References, Appendix,          │     │
│  │     Acknowledgements, Author Bios                   │     │
│  │   → Keep: Abstract, Intro, Method, Results,         │     │
│  │     Discussion, Conclusion                          │     │
│  │                                                     │     │
│  │ Step 4: Token Guard                                 │     │
│  │   → If text > 40,000 tokens → truncate to 40,000   │     │
│  │   → Set long_paper = true flag                      │     │
│  │                                                     │     │
│  │ Step 5: Build Prompt                                │     │
│  │   → Inject tier profile from TIER_PROFILES dict     │     │
│  │   → Inject paper text                               │     │
│  │   → Inject output JSON schema                       │     │
│  │   → Instruct: only use paper content, no external   │     │
│  │     knowledge, cite sections inline                 │     │
│  │                                                     │     │
│  │ Step 6: Claude API Call                             │     │
│  │   → Model: claude-sonnet-4-6                        │     │
│  │   → Max tokens: 4096                               │     │
│  │   → Response: structured JSON                       │     │
│  │                                                     │     │
│  │ Step 7: Pydantic validation                         │     │
│  │   → Validate JSON matches expected schema           │     │
│  │   → Return to frontend                              │     │
│  └─────────────────────────────────────────────────────┘     │
└───────────────────────┬─────────────────────────────────────┘
                        │  Anthropic Python SDK
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                   CLAUDE API (Anthropic)                     │
│                                                              │
│  Input:                                                      │
│  ┌──────────────────────────────────────────────────────┐    │
│  │ System prompt:                                        │    │
│  │   - Tier profile (what T2 knows / doesn't know)      │    │
│  │   - Instructions (grounding, cite sections, skip X)  │    │
│  │   - Output schema (exact JSON structure required)     │    │
│  │                                                       │    │
│  │ User message:                                         │    │
│  │   - Full paper text (stripped, cleaned)              │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  Output:                                                     │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Structured JSON with:                               │    │
│  │   - is_research_paper (bool)                         │    │
│  │   - simplified_explanation (string)                  │    │
│  │   - key_takeaways (array of strings)                 │    │
│  │   - curriculum_connections (array of strings)        │    │
│  │   - quiz_questions (array of {question, answer})     │    │
│  │   - concept_map (nested tree object)                 │    │
│  │   - sections_used (array)                            │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘

DATA FLOW SUMMARY:
User uploads PDF
  → Frontend sends to FastAPI
    → pdfplumber extracts text
      → Section parser strips noise
        → Prompt builder assembles context
          → Claude generates structured output
            → Pydantic validates schema
              → Frontend renders 5 sections
```

---

## 9. Tools & Libraries — What Each Does

### Frontend
| Tool | Version | Why We Use It |
|------|---------|---------------|
| **Next.js** | 14 | React framework with file-based routing. Handles pages, API calls, and deployment to Vercel out of the box. |
| **React** | 18 | UI component library — builds every interactive element. |
| **Tailwind CSS** | 3 | Utility-first CSS. Lets us match Pexcera's design fast without writing custom CSS files. |
| **shadcn/ui** | latest | Pre-built accessible components (buttons, cards, badges) styled with Tailwind. Speeds up UI without looking generic. |
| **react-dropzone** | latest | Drag-and-drop PDF upload area with built-in file type and size validation. |
| **axios** | latest | HTTP client for calling the FastAPI backend cleanly with proper error handling. |

### Backend
| Tool | Version | Why We Use It |
|------|---------|---------------|
| **FastAPI** | latest | Python web framework. Fast, async, auto-generates API docs. Perfect for AI apps. |
| **pdfplumber** | latest | Extracts clean text from PDFs including tables and multi-column layouts. More reliable than PyPDF2 for research papers. |
| **anthropic** (Python SDK) | latest | Official SDK for calling Claude API. Handles auth, retries, and structured responses. |
| **pydantic** | v2 | Validates that Claude's JSON output matches our exact schema before sending to frontend. Prevents broken UI. |
| **python-multipart** | latest | Enables FastAPI to receive file uploads (PDF) from the frontend. |
| **uvicorn** | latest | ASGI server that runs FastAPI in production on Railway. |

### AI
| Tool | Why We Use It |
|------|---------------|
| **Claude claude-sonnet-4-6** | 200k token context window handles full papers. Best at following complex structured output instructions. Strong at educational explanation. |

### Deployment
| Tool | What It Deploys |
|------|----------------|
| **Vercel** | Hosts the Next.js frontend. Free tier. Auto-deploys on git push. Gives shareable public URL. |
| **Railway** | Hosts the FastAPI backend. Simple Python deployment. Free tier sufficient for prototype. |

### Development
| Tool | Why |
|------|-----|
| **Python-dotenv** | Loads ANTHROPIC_API_KEY from .env file safely — never hardcoded |
| **CORS middleware** | Allows the Vercel frontend to call the Railway backend across domains |

---

## 10. Brand & Design

Pexcera uses a dark-themed, research-lab aesthetic common among serious AI companies. PaperLadder should feel like a native Pexcera product.

### Color Palette (Pexcera-aligned)
| Token | Color | Use |
|-------|-------|-----|
| Background | `#0a0a0f` | Page background — deep near-black |
| Surface | `#12121a` | Cards, panels |
| Border | `#1e1e2e` | Card borders, dividers |
| Primary | `#6c63ff` | Buttons, active states, tier badges — purple |
| Accent | `#00d4ff` | Highlights, hover states — cyan |
| Text Primary | `#f0f0ff` | Main body text |
| Text Secondary | `#8888aa` | Labels, captions |
| Success | `#22c55e` | Quiz correct, completed states |
| Warning | `#f59e0b` | Non-research paper banner |
| Error | `#ef4444` | Upload errors, API failures |

### Typography
- Font: **Inter** (Google Fonts) — clean, modern, readable for students
- Headings: bold, tracked slightly wide
- Body: 16px base, 1.6 line height

### Key UI Rules
- No light mode — dark only, matches Pexcera's research-lab identity
- Tier badges are pill-shaped, color-coded by tier (T0 grey → T5 purple gradient)
- All cards have subtle purple glow on hover (`box-shadow: 0 0 20px rgba(108, 99, 255, 0.2)`)
- Loading state uses a pulsing animation, not a spinner — feels more premium

---

*Spec version 1.0 — PaperLadder prototype for Pexcera AI Engineer application*
