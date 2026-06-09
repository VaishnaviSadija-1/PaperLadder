export interface Profile {
  name: string;
  tier: string;
  role: 'Student' | 'Instructor';
}

export interface QuizQuestion {
  question: string;
  answer: string;
}

export interface ConceptNode {
  label: string;
  children: ConceptNode[];
}

export interface AnalysisResult {
  is_research_paper: boolean;
  paper_title: string;
  tier_applied: string;
  simplified_explanation: string;
  key_takeaways: string[];
  curriculum_connections: string[];
  quiz_questions: QuizQuestion[];
  concept_map: { root: string; children: ConceptNode[] };
  sections_used: string[];
  sections_skipped: string[];
  long_paper: boolean;
}

export interface SavedAnalysis {
  id: string;
  paper_title: string;
  tier: string;
  timestamp: number;
  result: AnalysisResult;
}
