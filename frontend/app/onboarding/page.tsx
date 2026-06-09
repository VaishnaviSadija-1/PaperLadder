'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Profile } from '@/lib/types';

const TIERS = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5'];

const TIER_LABELS: Record<string, string> = {
  T0: 'T0 — Absolute Beginner',
  T1: 'T1 — Python Fundamentals',
  T2: 'T2 — ML Basics',
  T3: 'T3 — Deep Learning',
  T4: 'T4 — Transformers & GenAI',
  T5: 'T5 — Research Level',
};

const TIER_COLORS: Record<string, string> = {
  T0: '#666',
  T1: '#3b82f6',
  T2: '#06b6d4',
  T3: '#8b5cf6',
  T4: '#a855f7',
  T5: '#6c63ff',
};

export default function Onboarding() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [tier, setTier] = useState('');
  const [role, setRole] = useState<'Student' | 'Instructor'>('Student');
  const [error, setError] = useState('');

  function validate(): string | null {
    if (!name.trim() || name.trim().length < 2) return 'Name must be at least 2 characters.';
    if (name.trim().length > 50) return 'Name must be under 50 characters.';
    if (!/^[a-zA-Z\s]+$/.test(name.trim())) return 'Name can only contain letters and spaces.';
    if (!tier) return 'Please select your tier.';
    return null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) { setError(err); return; }

    const profile: Profile = { name: name.trim(), tier, role };
    localStorage.setItem('pl_profile', JSON.stringify(profile));
    router.push('/dashboard');
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
            <span style={{ color: 'var(--primary)' }}>Paper</span>
            <span style={{ color: 'var(--text-primary)' }}>Ladder</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.4rem', fontSize: '0.9rem' }}>
            Powered by Pexcera · AI Research Explainer
          </p>
        </div>

        <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.4rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Create your profile</h2>

          {/* Name */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', fontWeight: 500 }}>
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Arya Sharma"
              style={{
                width: '100%', background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '0.65rem 0.9rem', color: 'var(--text-primary)',
                fontSize: '0.95rem', outline: 'none',
              }}
            />
          </div>

          {/* Role */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.6rem', fontWeight: 500 }}>
              I am a…
            </label>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {(['Student', 'Instructor'] as const).map(r => (
                <button
                  key={r} type="button"
                  onClick={() => setRole(r)}
                  style={{
                    flex: 1, padding: '0.6rem', borderRadius: 8, fontWeight: 600,
                    fontSize: '0.9rem', cursor: 'pointer', border: 'none',
                    background: role === r ? 'var(--primary)' : 'var(--bg)',
                    color: role === r ? '#fff' : 'var(--text-secondary)',
                    outline: role === r ? 'none' : '1px solid var(--border)',
                    transition: 'all 0.15s',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Tier */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.6rem', fontWeight: 500 }}>
              {role === 'Student' ? 'My Pexcera Tier' : 'Default Tier (can change per analysis)'}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {TIERS.map(t => (
                <button
                  key={t} type="button"
                  onClick={() => setTier(t)}
                  style={{
                    padding: '0.6rem 0.8rem', borderRadius: 8, fontWeight: 600,
                    fontSize: '0.82rem', cursor: 'pointer', textAlign: 'left',
                    border: tier === t ? `2px solid ${TIER_COLORS[t]}` : '1px solid var(--border)',
                    background: tier === t ? `${TIER_COLORS[t]}20` : 'var(--bg)',
                    color: tier === t ? TIER_COLORS[t] : 'var(--text-secondary)',
                    transition: 'all 0.15s',
                  }}
                >
                  {TIER_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p style={{ color: 'var(--error)', fontSize: '0.85rem', margin: 0 }}>{error}</p>
          )}

          <button className="btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}>
            Enter PaperLadder →
          </button>
        </form>
      </div>
    </div>
  );
}
