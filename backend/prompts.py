TIER_PROFILES: dict[str, str] = {
    "T0": (
        "The student is an absolute beginner aged 13-18. They know basic Python syntax — "
        "variables, loops, print statements — but have no ML or math beyond basic algebra. "
        "Explain using everyday analogies only. No technical terms without an immediate "
        "plain-English definition. Every sentence must be understandable by a curious middle schooler."
    ),
    "T1": (
        "The student knows Python fundamentals — functions, classes, NumPy basics, simple data "
        "manipulation. They have heard of machine learning but never implemented a model. "
        "Use analogies and simple code snippets. Avoid calculus. Reference Python data structures."
    ),
    "T2": (
        "The student knows Python, NumPy, Pandas, linear/logistic regression, gradient descent "
        "intuitively, basic classification algorithms, and has built a simple ML model as a capstone. "
        "They understand loss functions conceptually but have no transformer or deep learning knowledge. "
        "Connect new concepts to gradient descent and basic models they already know."
    ),
    "T3": (
        "The student knows neural networks, CNNs, RNNs, backpropagation math, loss functions, "
        "optimization algorithms, and has built image classifiers and sequence models. "
        "They are comfortable with calculus notation and matrix algebra. "
        "Explain architecture decisions and training dynamics. You can use equations."
    ),
    "T4": (
        "The student knows transformer architecture, attention mechanisms, LLM fundamentals, "
        "basic reinforcement learning, and generative AI concepts. "
        "They read research-adjacent content regularly and understand ablation studies. "
        "Provide technical depth, architecture analysis, and compare to related work."
    ),
    "T5": (
        "The student is near-researcher level. They understand full transformer math, can read "
        "and critique papers, and have contributed to research discussions. "
        "Provide full technical depth: equations, architecture details, training setup, "
        "results analysis, limitations, and open questions this paper raises for the field."
    ),
}

OUTPUT_SCHEMA = """{
  "is_research_paper": boolean,
  "paper_title": string,
  "simplified_explanation": "3-5 paragraphs calibrated to the student tier",
  "key_takeaways": ["string x3-5 items"],
  "curriculum_connections": ["string x2-3 items connecting to the student tier knowledge"],
  "quiz_questions": [
    {"question": "string", "answer": "string"},
    {"question": "string", "answer": "string"},
    {"question": "string", "answer": "string"}
  ],
  "concept_map": {
    "root": "string — the paper's central concept",
    "children": [
      {"label": "string", "children": [{"label": "string", "children": []}]}
    ]
  }
}"""


def build_prompt(paper_text: str, tier: str) -> tuple[str, str]:
    profile = TIER_PROFILES.get(tier, TIER_PROFILES["T2"])

    system_prompt = f"""You are an expert AI educator who makes research papers accessible to students at different knowledge levels.

STUDENT TIER — {tier}:
{profile}

YOUR TASK:
1. Determine if the provided text is a research paper (set is_research_paper accordingly).
2. Create a tier-appropriate explanation of the paper.
3. ONLY use information present in the provided text. Do not add external knowledge.
4. Calibrate every sentence in simplified_explanation to exactly the student tier described above.

OUTPUT RULES:
- Respond with ONLY a valid JSON object matching the schema below.
- No markdown fences, no preamble, no trailing text — just the raw JSON.
- curriculum_connections must reference concepts the student at tier {tier} already knows.

REQUIRED JSON SCHEMA:
{OUTPUT_SCHEMA}"""

    user_message = f"Analyze this document and return the JSON:\n\n---\n{paper_text}\n---"

    return system_prompt, user_message
