import { ArrowRight, ArrowUpRight, Search, BookOpen, Library, Languages, Layers, Sun, Moon, Menu, X, Copy, Check, ChevronRight, Code } from 'lucide-react';

const icons = { arrow: ArrowRight, diagonal: ArrowUpRight, search: Search, book: BookOpen, library: Library, language: Languages, layers: Layers, sun: Sun, moon: Moon, menu: Menu, close: X, copy: Copy, check: Check, chevron: ChevronRight, code: Code };

export function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  const Component = icons[name];
  return <Component size={size} strokeWidth={1.5} aria-hidden="true" />;
}
