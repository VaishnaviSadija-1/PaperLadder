'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Root() {
  const router = useRouter();
  useEffect(() => {
    const profile = localStorage.getItem('pl_profile');
    router.replace(profile ? '/dashboard' : '/onboarding');
  }, [router]);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div className="pulse" style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading…</div>
    </div>
  );
}
