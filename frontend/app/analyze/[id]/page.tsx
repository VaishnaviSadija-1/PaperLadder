'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SavedAnalysis, ConceptNode } from '@/lib/types';

const TIER_COLORS: Record<string, string> = {
  T0: '#666', T1: '#3b82f6', T2: '#06b6d4',
  T3: '#8b5cf6', T4: '#a855f7', T5: '#6c63ff',
};

function TierBadge({ tier }: { tier: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '0.2rem 0.75rem', borderRadius: 999,
      fontWeight: 700, fontSize: '0.78rem', letterSpacing: '0.05em',
      background: `${TIER_COLORS[tier] || '#6c63ff'}22`,
      color: TIER_COLORS[tier] || '#6c63ff',
      border: `1px solid ${TIER_COLORS[tier] || '#6c63ff'}44`,
    }}>
      {tier}
    </span>
  );
}

function ConceptMapTree({ node, depth = 0 }: { node: ConceptNode | { root: string; children: ConceptNode[] }; depth?: number }) {
  const label = 'root' in node ? node.root : node.label;
  const children = node.children || [];
  return (
    <div style={{ paddingLeft: depth > 0 ? '1.25rem' : 0 }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
        padding: '0.3rem 0.75rem', borderRadius: 6, marginBottom: '0.35rem',
        background: depth === 0 ? 'var(--primary)' : depth === 1 ? 'rgba(108,99,255,0.15)' : 'rgba(108,99,255,0.07)',
        color: depth === 0 ? '#fff' : 'var(--text-primary)',
        fontSize: depth === 0 ? '0.9rem' : '0.84rem', fontWeight: depth === 0 ? 700 : 500,
        border: depth > 0 ? '1px solid var(--border)' : 'none',
      }}>
        {depth > 0 && <span style={{ color: 'var(--primary)', fontSize: '0.7rem' }}>◈</span>}
        {label}
      </div>
      {children.length > 0 && (
        <div style={{ borderLeft: '1px solid var(--border)', marginLeft: '0.75rem', paddingLeft: '0.5rem' }}>
          {children.map((child, i) => (
            <ConceptMapTree key={i} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

function QuizCard({ questions }: { questions: { question: string; answer: string }[] }) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {questions.map((q, i) => (
        <div key={i} className="card" style={{ padding: '1rem 1.2rem' }}>
          <p style={{ margin: '0 0 0.6rem', fontWeight: 600, fontSize: '0.92rem' }}>
            Q{i + 1}. {q.question}
          </p>
          {revealed[i] ? (
            <p style={{ margin: 0, color: 'var(--success)', fontSize: '0.88rem', padding: '0.5rem 0.75rem', background: 'rgba(34,197,94,0.08)', borderRadius: 6 }}>
              ✓ {q.answer}
            </p>
          ) : (
            <button
              className="btn-ghost"
              onClick={() => setRevealed(r => ({ ...r, [i]: true }))}
              style={{ fontSize: '0.82rem', padding: '0.35rem 0.9rem' }}
            >
              Reveal answer
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function AnalyzePage() {
  const router = useRouter();
  const [entry, setEntry] = useState<SavedAnalysis | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('pl_latest');
    if (!raw) { router.replace('/dashboard'); return; }
    setEntry(JSON.parse(raw));
  }, [router]);

  if (!entry) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="pulse" style={{ color: 'var(--text-secondary)' }}>Loading…</div>
    </div>
  );

  const r = entry.result;

  return (
    <div style={{ minHeight: '100vh', maxWidth: 820, margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <button
          className="btn-ghost"
          onClick={() => router.push('/dashboard')}
          style={{ fontSize: '0.85rem', padding: '0.4rem 0.9rem' }}
        >
          ← Dashboard
        </button>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Analysis</span>
      </div>

      {/* Non-research paper: show warning only, stop here */}
      {!r.is_research_paper && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '50vh', textAlign: 'center', gap: '1.5rem',
        }}>
          <div style={{ fontSize: '3rem' }}>⚠️</div>
          <div className="card" style={{ maxWidth: 480, padding: '2rem', borderColor: 'rgba(245,158,11,0.4)' }}>
            <h2 style={{ margin: '0 0 0.75rem', color: 'var(--warning)', fontSize: '1.15rem', fontWeight: 700 }}>
              Not a Research Paper
            </h2>
            <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
              The uploaded document doesn&apos;t appear to be a research paper.
              PaperLadder is designed for academic papers — please upload a research paper to get a full analysis.
            </p>
            <button className="btn-primary" onClick={() => router.push('/dashboard')} style={{ width: '100%', justifyContent: 'center' }}>
              ← Try a Different Paper
            </button>
          </div>
        </div>
      )}

      {/* All content below only renders for actual research papers */}
      {r.is_research_paper && <>

      {/* Title + meta */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
          <TierBadge tier={r.tier_applied} />
          {r.long_paper && (
            <span style={{
              padding: '0.2rem 0.75rem', borderRadius: 999, fontSize: '0.78rem', fontWeight: 600,
              background: 'rgba(0,212,255,0.1)', color: 'var(--accent)',
              border: '1px solid rgba(0,212,255,0.25)',
            }}>
              Long paper — core sections only
            </span>
          )}
        </div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          {r.paper_title}
        </h1>
      </div>

      {/* Sections used / skipped */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '0.9rem 1.2rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div>
          <p style={{ margin: '0 0 0.3rem', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Sections Analysed
          </p>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--success)' }}>
            {r.sections_used.join(' · ') || 'Full Paper'}
          </p>
        </div>
        {r.sections_skipped.length > 0 && (
          <div>
            <p style={{ margin: '0 0 0.3rem', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Skipped
            </p>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {r.sections_skipped.join(' · ')}
            </p>
          </div>
        )}
      </div>

      {/* Grid layout for the 5 sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

        {/* 1. Explanation */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
            📖 Explanation
          </h2>
          <p style={{ margin: 0, lineHeight: 1.75, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
            {r.simplified_explanation}
          </p>
        </div>

        {/* 2. Key Takeaways */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
            ⚡ Key Takeaways
          </h2>
          <ul style={{ margin: 0, padding: '0 0 0 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {r.key_takeaways.map((t, i) => (
              <li key={i} style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>{t}</li>
            ))}
          </ul>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
          {/* 3. Curriculum Connections */}
          <div className="card">
            <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
              🔗 Curriculum Connections
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {r.curriculum_connections.map((c, i) => (
                <div key={i} style={{
                  padding: '0.6rem 0.85rem', borderRadius: 8, fontSize: '0.88rem',
                  background: 'rgba(108,99,255,0.08)', borderLeft: '3px solid var(--primary)',
                  color: 'var(--text-primary)',
                }}>
                  {c}
                </div>
              ))}
            </div>
          </div>

          {/* 4. Concept Map */}
          <div className="card">
            <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
              🗺 Concept Map
            </h2>
            <ConceptMapTree node={r.concept_map} />
          </div>
        </div>

        {/* 5. Quiz */}
        <div className="card">
          <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>
            🧠 Test Your Understanding
          </h2>
          <QuizCard questions={r.quiz_questions} />
        </div>

      </div>

      <div style={{ textAlign: 'center', marginTop: '2.5rem', paddingBottom: '2rem' }}>
        <button className="btn-primary" onClick={() => router.push('/dashboard')}>
          ← Analyse Another Paper
        </button>
      </div>

      </>}
    </div>
  );
}
