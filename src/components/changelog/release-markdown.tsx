import type { ReactNode } from 'react';
import { isSafeHttpUrl } from '@/lib/github-changelog';

type Block =
  | { kind: 'heading'; level: 3 | 4 | 5; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'blockquote'; lines: string[] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'hr' };

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe =
    /(`[^`]+`)|(\[[^\]]+\]\([^)]+\))|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*]+\*)|(https?:\/\/[^\s<)]+)/g;
  let lastIndex = 0;
  let tokenIdx = 0;

  for (const match of text.matchAll(tokenRe)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const full = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (match[1]) {
      nodes.push(<code key={key}>{full.slice(1, -1)}</code>);
    } else if (match[2]) {
      const linkParts = full.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkParts) {
        const [, label, rawUrl] = linkParts;
        const trimmedUrl = rawUrl.trim();
        if (isSafeHttpUrl(trimmedUrl)) {
          nodes.push(
            <a key={key} href={trimmedUrl} target="_blank" rel="noreferrer noopener">
              {label}
            </a>,
          );
        } else {
          nodes.push(label);
        }
      } else {
        nodes.push(full);
      }
    } else if (match[3]) {
      nodes.push(<strong key={key}>{renderInline(full.slice(2, -2), `${key}-b`)}</strong>);
    } else if (match[4]) {
      nodes.push(<em key={key}>{renderInline(full.slice(1, -1), `${key}-i`)}</em>);
    } else if (match[5]) {
      const trailingPunct = full.match(/[.,;:!?)]+$/)?.[0] ?? '';
      const cleanUrl = trailingPunct ? full.slice(0, -trailingPunct.length) : full;
      if (isSafeHttpUrl(cleanUrl)) {
        nodes.push(
          <a key={key} href={cleanUrl} target="_blank" rel="noreferrer noopener">
            {cleanUrl}
          </a>,
        );
        if (trailingPunct) nodes.push(trailingPunct);
      } else {
        nodes.push(full);
      }
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [text];
}

function parseMarkdownBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^```/.test(trimmed)) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ kind: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const rawLevel = headingMatch[1].length;
      const level: 3 | 4 | 5 = rawLevel <= 3 ? 3 : rawLevel === 4 ? 4 : 5;
      blocks.push({ kind: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ kind: 'blockquote', lines: quoteLines });
      continue;
    }

    const unorderedMatch = line.match(/^\s*[-*+]\s+(.+)$/);
    if (unorderedMatch) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = cur.match(/^\s*[-*+]\s+(.+)$/);
        if (m) {
          items.push(m[1].trim());
          i += 1;
        } else if (cur.trim() && /^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1] += ' ' + cur.trim();
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ kind: 'list', ordered: false, items });
      continue;
    }

    const orderedMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (orderedMatch) {
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = cur.match(/^\s*\d+\.\s+(.+)$/);
        if (m) {
          items.push(m[1].trim());
          i += 1;
        } else if (cur.trim() && /^\s{2,}/.test(cur) && items.length > 0) {
          items[items.length - 1] += ' ' + cur.trim();
          i += 1;
        } else {
          break;
        }
      }
      blocks.push({ kind: 'list', ordered: true, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^```/.test(cur) ||
        /^#{1,6}\s+/.test(cur) ||
        /^>\s?/.test(cur) ||
        /^(?:-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        /^\s*[-*+]\s+/.test(lines[i]) ||
        /^\s*\d+\.\s+/.test(lines[i])
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
    } else {
      i += 1;
    }
  }

  return blocks;
}

export function ReleaseMarkdown({ content }: { content: string }) {
  if (!content.trim()) return null;
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="changelog-prose">
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        switch (block.kind) {
          case 'heading': {
            if (block.level === 3) return <h3 key={key}>{renderInline(block.text, key)}</h3>;
            if (block.level === 4) return <h4 key={key}>{renderInline(block.text, key)}</h4>;
            return <h5 key={key}>{renderInline(block.text, key)}</h5>;
          }
          case 'paragraph':
            return <p key={key}>{renderInline(block.text, key)}</p>;
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag key={key}>
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`}>{renderInline(item, `${key}-li-${itemIdx}`)}</li>
                ))}
              </ListTag>
            );
          }
          case 'blockquote':
            return (
              <blockquote key={key}>
                {block.lines.map((line, lineIdx) => (
                  <p key={`${key}-q-${lineIdx}`}>{renderInline(line, `${key}-q-${lineIdx}`)}</p>
                ))}
              </blockquote>
            );
          case 'code':
            return (
              <pre key={key} data-lang={block.lang || undefined}>
                <code>{block.code}</code>
              </pre>
            );
          case 'hr':
            return <hr key={key} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
