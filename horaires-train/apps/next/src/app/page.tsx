'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Pending } from '@/core/guards';

/** L'application s'ouvre sur les départs */
export default function HomePage() {
  const router = useRouter();
  useEffect(() => router.replace('/app'), [router]);
  return <Pending />;
}
