'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// /analyze redirects to dashboard — results live at /analyze/[id]
export default function AnalyzeIndex() {
  const router = useRouter();
  useEffect(() => { router.replace('/dashboard'); }, [router]);
  return null;
}
