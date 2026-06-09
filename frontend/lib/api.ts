import axios from 'axios';
import { AnalysisResult } from './types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function analyzePaper(
  file: File,
  tier: string,
  role: string
): Promise<AnalysisResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('tier', tier);
  form.append('role', role);

  const { data } = await axios.post<AnalysisResult>(`${BASE}/analyze`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120_000,
  });

  return data;
}
