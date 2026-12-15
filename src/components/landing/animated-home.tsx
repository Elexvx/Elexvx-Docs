'use client';

import Link from 'next/link';
import { useDocsLocale } from '@/components/providers';
import { Icon } from '@/components/ui/icon';
import { SignalHeroTitle } from './signal-hero-title';
import { ElexvxMark } from './elexvx-mark';

const projectIcons = { humite: 'library', vocabulary: 'language', framework: 'layers' } as const;

export function AnimatedHome() {
  const { t, href, modules, defaultDocsRoute } = useDocsLocale();

  return (
    <main id="main-content" className="landing-main">
      <section className="landing-hero" data-devday-banner="" aria-labelledby="landing-title">
        <h1 id="landing-title" className="sr-only">
          {t('Elexvx 开发者文档')}
        </h1>
        <div className="devday-copy">
          <div className="devday-wordmark">
            <SignalHeroTitle />
          </div>
          <div className="landing-actions">
            <Link className="landing-primary" href={defaultDocsRoute}>
              {t('浏览文档')}
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </div>
        <div className="devday-character">
          <ElexvxMark />
        </div>
      </section>
      <section className="landing-projects" id="projects" aria-label={t('项目文档')}>
        {modules.map(module => (
          <Link
            className={'landing-image-card landing-project landing-project-' + module.id}
            href={href('/' + module.id + '/')}
            key={module.id}
          >
            <Icon name={projectIcons[module.id] ?? 'book'} size={24} />
            <div>
              <h2>{module.name}</h2>
              <p>{module.description}</p>
            </div>
            <span>
              {module.label} <Icon name="arrow" size={16} />
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}
