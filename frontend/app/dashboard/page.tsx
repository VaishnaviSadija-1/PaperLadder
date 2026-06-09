'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { analyzePaper } from '@/lib/api';
import { Profile, SavedAnalysis } from '@/lib/types';

const TIER_COLORS: Record<string, string> = {
  T0: '#666', T1: '#3b82f6', T2: '#06b6d4',
  T3: '#8b5cf6', T4: '#a855f7', T5: '#6c63ff',
};

const TIERS = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5'];

function TierBadge({ tier }: { tier: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '0.2rem 0.75rem',
      borderRadius: 999, fontWeight: 700, fontSize: '0.78rem',
      letterSpacing: '0.05em', background: `${TIER_COLORS[tier]}22`,
      color: TIER_COLORS[tier], border: `1px solid ${TIER_COLORS[tier]}44`,
    }}>
      {tier}
    </span>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [history, setHistory] = useState<SavedAnalysis[]>([]);
  const [activeTier, setActiveTier] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('pl_profile');
    if (!raw) { router.replace('/onboarding'); return; }
    const p: Profile = JSON.parse(raw);
    setProfile(p);
    setActiveTier(p.tier);
    const hist = JSON.parse(localStorage.getItem('pl_history') || '[]');
    setHistory(hist);
  }, [router]);

  const onDrop = useCallback(async (accepted: File[], rejected: { file: File }[]) => {
    setUploadError('');
    if (rejected.length > 0) {
      setUploadError('Only PDF files are supported.');
      return;
    }
    const file = accepted[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setUploadError('File too large. Max size is 20MB.');
      return;
    }
    setFileName(file.name);
    setLoading(true);
    try {
      const result = await analyzePaper(file, activeTier, profile!.role);
      const entry: SavedAnalysis = {
        id: Date.now().toString(),
        paper_title: result.paper_title,
        tier: activeTier,
        timestamp: Date.now(),
        result,
      };
      const updated = [entry, ...history].slice(0, 20);
      localStorage.setItem('pl_history', JSON.stringify(updated));
      localStorage.setItem('pl_latest', JSON.stringify(entry));
      router.push(`/analyze/${entry.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Analysis failed. Please try again.';
      setUploadError(msg);
    } finally {
      setLoading(false);
    }
  }, [activeTier, history, profile, router]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    disabled: loading,
  });

  function signOut() {
    localStorage.clear();
    router.replace('/onboarding');
  }

  if (!profile) return null;

  return (
    <div style={{ minHeight: '100vh', maxWidth: 780, margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
        <div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            <span style={{ color: 'var(--primary)' }}>Paper</span>Ladder
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
            Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{profile.name}</strong>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <TierBadge tier={activeTier} />
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', background: 'var(--surface)', padding: '0.2rem 0.6rem', borderRadius: 6, border: '1px solid var(--border)' }}>
            {profile.role}
          </span>
          <button className="btn-ghost" onClick={signOut} style={{ fontSize: '0.82rem', padding: '0.35rem 0.85rem' }}>Sign out</button>
        </div>
      </header>

      {/* Instructor tier toggle */}
      {profile.role === 'Instructor' && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Preview as tier:
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {TIERS.map(t => (
              <button
                key={t}
                onClick={() => setActiveTier(t)}
                style={{
                  padding: '0.35rem 0.85rem', borderRadius: 999, fontWeight: 700,
                  fontSize: '0.8rem', cursor: 'pointer', border: 'none',
                  background: activeTier === t ? TIER_COLORS[t] : `${TIER_COLORS[t]}18`,
                  color: activeTier === t ? '#fff' : TIER_COLORS[t],
                  transition: 'all 0.15s',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upload zone */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: '0 0 1.2rem', fontSize: '1.1rem', fontWeight: 700 }}>
          Analyze a Research Paper
        </h2>

        <div
          {...getRootProps()}
          style={{
            border: `2px dashed ${isDragActive ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 10, padding: '2.5rem 1.5rem', textAlign: 'center',
            cursor: loading ? 'not-allowed' : 'pointer',
            background: isDragActive ? 'rgba(108,99,255,0.06)' : 'var(--bg)',
            transition: 'all 0.2s',
          }}
        >
          <input {...getInputProps()} />
          {loading ? (
            <div>
              <div className="pulse" style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>⚙️</div>
              <p style={{ color: 'var(--primary)', fontWeight: 600, margin: 0 }}>Analyzing <em>{fileName}</em>…</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.4rem 0 0' }}>
                Claude is reading the paper at <strong>{activeTier}</strong> level
              </p>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>📄</div>
              <p style={{ fontWeight: 600, margin: '0 0 0.3rem', color: 'var(--text-primary)' }}>
                {isDragActive ? 'Drop it here!' : 'Drag & drop your PDF here'}
              </p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
                or <span style={{ color: 'var(--primary)', textDecoration: 'underline', cursor: 'pointer' }}>browse to upload</span> · PDF only · max 20MB
              </p>
            </div>
          )}
        </div>

        {uploadError && (
          <div style={{
            marginTop: '1rem', padding: '0.75rem 1rem', borderRadius: 8,
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            color: 'var(--error)', fontSize: '0.88rem',
          }}>
            ⚠ {uploadError}
          </div>
        )}
      </div>

      {/* History */}
      {history.length > 0 && (
        <div>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Past Analyses
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {history.map(item => (
              <div
                key={item.id}
                className="card"
                style={{ cursor: 'pointer', padding: '1rem 1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                onClick={() => {
                  localStorage.setItem('pl_latest', JSON.stringify(item));
                  router.push(`/analyze/${item.id}`);
                }}
              >
                <div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem' }}>{item.paper_title}</p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {new Date(item.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <TierBadge tier={item.tier} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
