import type { IconName } from '@/components/ui/icon';

export interface NavigationLink {
  label: string;
  href: string;
  external?: boolean;
  raw?: boolean;
}

export interface NavigationCard {
  eyebrow?: string;
  title: string;
  description: string;
  href: string;
  icon: IconName;
  featured?: boolean;
  external?: boolean;
  raw?: boolean;
}

export interface NavigationGroup {
  id: 'docs';
  label: string;
  href: string;
  cards: NavigationCard[];
  columns: Array<{ title: string; links: NavigationLink[] }>;
}

export function getHeaderMenuGroups(
  modules: ReadonlyArray<{ id: string; name: string; label?: string; description?: string }>,
): NavigationGroup[] {
  const primaryModuleHref = modules[0] ? '/' + modules[0].id + '/' : '/humite/';

  return [
    {
      id: 'docs',
      label: '文档',
      href: primaryModuleHref,
      cards: modules.map(module => ({
        eyebrow: module.label || '项目文档',
        title: module.name,
        description:
          module.description || '在自己的服务器管理藏书、双引擎精读、三维书楼漫游、文章剪藏与加密书库。',
        href: '/' + module.id + '/',
        icon: 'library',
        featured: true,
      })),
      columns: [
        {
          title: '项目文档',
          links: [
            ...modules.map(module => ({
              label: module.name,
              href: '/' + module.id + '/',
            })),
            { label: '更新日志', href: '/changelog/' },
          ],
        },
      ],
    },
  ];
}
