'use client';

import { useEffect, useId, useState } from 'react';
import { useDocsTheme } from '@/components/providers';

export function Mermaid({ chart }: { chart: string }) {
  const id = useId();
  const { light } = useDocsTheme();
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const renderId = `mermaid-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

    async function renderChart() {
      try {
        const { default: mermaid } = await import('mermaid');
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          fontFamily: 'inherit',
          theme: light ? 'default' : 'dark',
        });
        const { svg: rendered } = await mermaid.render(renderId, chart);
        if (!active) return;
        setSvg(rendered);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      }
    }

    void renderChart();
    return () => {
      active = false;
    };
  }, [chart, id, light]);

  return (
    <div
      className="mermaid-diagram not-prose my-6 overflow-x-auto rounded-xl border border-fd-border bg-fd-card p-4"
      data-mermaid=""
    >
      {error ? (
        <pre className="m-0 text-xs text-fd-muted-foreground whitespace-pre-wrap">{chart}</pre>
      ) : svg ? (
        <div
          className="flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <pre className="m-0 text-xs text-fd-muted-foreground whitespace-pre-wrap">{chart}</pre>
      )}
    </div>
  );
}
