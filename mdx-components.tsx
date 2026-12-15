import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import { Banner } from 'fumadocs-ui/components/banner';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';
import { File, Files, Folder } from 'fumadocs-ui/components/files';
import {
  ImageZoom,
  Lightbox,
  type ImageZoomProps,
} from 'fumadocs-ui/components/image-zoom';
import { InlineTOC } from 'fumadocs-ui/components/inline-toc';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import {
  Tab,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from 'fumadocs-ui/components/tabs';
import { TypeTable } from 'fumadocs-ui/components/type-table';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef } from 'react';
import { Mermaid } from '@/components/docs/mermaid';
import { DocLink } from '@/lib/mdx-links';
import { cn } from '@/lib/utils';

type DocImageProps = ComponentPropsWithoutRef<'img'> &
  Pick<ImageZoomProps, 'zoomInProps' | 'rmiz' | 'caption'>;

function DocImage({
  zoomInProps,
  rmiz,
  caption,
  className,
  alt = '',
  src,
  ...imgProps
}: DocImageProps) {
  const resolvedSrc = typeof src === 'string' ? src : undefined;
  // Static export uses unoptimized assets; passing explicit <img> child preserves eager SVG/PNG rendering inside Lightbox/ImageZoom.
  return (
    <ImageZoom
      src={resolvedSrc ?? ''}
      alt={alt}
      title={imgProps.title}
      zoomInProps={zoomInProps}
      rmiz={rmiz}
      caption={caption}
    >
      <img
        {...imgProps}
        src={src}
        alt={alt}
        className={cn(
          'block mx-auto max-w-full max-h-[500px] w-auto h-auto rounded-[var(--doc-radius-panel)] border border-[var(--doc-soft-rule)] bg-[var(--surface)]',
          className,
        )}
      />
    </ImageZoom>
  );
}

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    CodeBlock,
    Pre,
    Tabs,
    Tab,
    TabsList,
    TabsTrigger,
    TabsContent,
    Steps,
    Step,
    Accordions,
    Accordion,
    Files,
    Folder,
    File,
    TypeTable,
    Banner,
    InlineTOC,
    ImageZoom,
    Lightbox,
    Mermaid,
    img: DocImage,
    a: DocLink,
    ...components,
  };
}

export const useMDXComponents = getMDXComponents;
