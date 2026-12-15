'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function StaticRedirect({
  target,
  heading,
  linkLabel,
}: {
  target: string;
  heading: string;
  linkLabel: string;
}) {
  const router = useRouter();

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <main id="main-content" className="not-found">
      <h1>{heading}</h1>
      <p>
        <Link className="text-link" href={target}>
          {linkLabel}
        </Link>
      </p>
    </main>
  );
}
