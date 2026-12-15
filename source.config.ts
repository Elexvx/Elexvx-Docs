import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  transformerMetaHighlight,
  transformerMetaWordHighlight,
} from '@shikijs/transformers';
import {
  rehypeCodeDefaultOptions,
  remarkDirectiveAdmonition,
  remarkMdxFiles,
  remarkMdxMermaid,
  remarkSteps,
} from 'fumadocs-core/mdx-plugins';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { defineConfig, defineDocs, remarkInclude } from 'fumadocs-mdx/config';
import lastModified from 'fumadocs-mdx/plugins/last-modified';
import rehypeKatex from 'rehype-katex';
import remarkDirective from 'remark-directive';
import remarkMath from 'remark-math';

export const humiteDocs = defineDocs({
  dir: 'content/humite',
  docs: {
    schema: pageSchema,
  },
  meta: {
    schema: metaSchema,
  },
});

interface MdastNodeLike {
  type: string;
  name?: string;
  value?: string;
  children?: MdastNodeLike[];
}

function remarkPreserveTextDirectives() {
  return (tree: MdastNodeLike) => {
    const visit = (node: MdastNodeLike) => {
      if (!Array.isArray(node.children)) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.type === 'textDirective' || child.type === 'leafDirective') {
          const prefix = child.type === 'leafDirective' ? '::' : ':';
          const replacement: MdastNodeLike[] = [
            { type: 'text', value: `${prefix}${child.name ?? ''}` },
            ...(child.children ?? []),
          ];
          node.children.splice(i, 1, ...replacement);
          i += replacement.length - 1;
          continue;
        }
        visit(child);
      }
    };
    visit(tree);
  };
}

const execFileAsync = promisify(execFile);
let gitTimestampsPromise: Promise<Map<string, Date>> | null = null;

function getGitContentTimestamps(): Promise<Map<string, Date>> {
  if (gitTimestampsPromise) return gitTimestampsPromise;
  gitTimestampsPromise = (async () => {
    const timestamps = new Map<string, Date>();
    try {
      const { stdout: rootOut } = await execFileAsync('git', ['rev-parse', '--show-toplevel']);
      const repoRoot = rootOut.trim();
      if (!repoRoot) return timestamps;

      const { stdout } = await execFileAsync('git', [
        '-c',
        'core.quotepath=off',
        'log',
        '--format=commit:%aI',
        '--name-only',
        '--',
        'content',
      ]);
      let currentDate: Date | undefined;
      for (const line of stdout.split('\n')) {
        if (line.startsWith('commit:')) {
          const parsed = new Date(line.slice(7));
          currentDate = Number.isNaN(parsed.getTime()) ? undefined : parsed;
        } else if (line.length > 0 && currentDate) {
          const absFile = path.join(repoRoot, line);
          if (!timestamps.has(absFile)) {
            timestamps.set(absFile, currentDate);
          }
        }
      }
    } catch {
      // Git metadata may be absent in isolated build environments.
    }
    return timestamps;
  })();
  return gitTimestampsPromise;
}

async function resolveDocLastModified(filePath: string): Promise<Date | undefined> {
  const absPath = path.resolve(filePath);
  const gitTimestamps = await getGitContentTimestamps();
  const committed = gitTimestamps.get(absPath);
  if (committed) return committed;

  try {
    const info = await stat(absPath);
    return info.mtime;
  } catch {
    return undefined;
  }
}

export default defineConfig({
  plugins: [lastModified({ versionControl: resolveDocLastModified })],
  mdxOptions: {
    remarkImageOptions: {
      useImport: false,
    },
    remarkPlugins: v => [
      remarkMath,
      remarkDirective,
      remarkDirectiveAdmonition,
      remarkPreserveTextDirectives,
      remarkSteps,
      remarkInclude,
      remarkMdxFiles,
      remarkMdxMermaid,
      ...v,
    ],
    rehypePlugins: v => [rehypeKatex, ...v],
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      transformers: [
        ...(rehypeCodeDefaultOptions.transformers ?? []),
        transformerMetaHighlight(),
        transformerMetaWordHighlight(),
      ],
    },
  },
});
