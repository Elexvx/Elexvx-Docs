import { Children, isValidElement, type ReactNode } from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { Link } from '@rspress/core/theme-original';

type TabProps = { label: string; value: string; children: ReactNode };
export function Tab({ children }: TabProps) { return <>{children}</>; }

/** Semantic tabs with arrow-key navigation, focus management, and SSR content. */
export function Tabs({ children, label, defaultValue }: { children: ReactNode; label: string; defaultValue?: string }) {
  const tabs = Children.toArray(children).filter(child => isValidElement<TabProps>(child) && child.type === Tab);
  const items = tabs.filter(isValidElement<TabProps>);
  if (import.meta.env.SSG_MD) return <>{items.map(tab => <section key={tab.props.value}><strong>{tab.props.label}</strong>{tab.props.children}</section>)}</>;
  return <TabsPrimitive.Root className="md-tabs" defaultValue={defaultValue || items[0]?.props.value}>
    <TabsPrimitive.List className="md-tabs-list" aria-label={label}>
      {items.map(tab => <TabsPrimitive.Trigger key={tab.props.value} value={tab.props.value}>{tab.props.label}</TabsPrimitive.Trigger>)}
    </TabsPrimitive.List>
    {items.map(tab => <TabsPrimitive.Content className="md-tab-panel" key={tab.props.value} value={tab.props.value} forceMount>{tab.props.children}</TabsPrimitive.Content>)}
  </TabsPrimitive.Root>;
}

export function CardGrid({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) { return <div className={'md-card-grid' + (columns === 3 ? ' md-card-grid-three' : '')}>{children}</div>; }
export function Card({ title, href, eyebrow, children }: { title: string; href: string; eyebrow?: string; children: ReactNode }) {
  return <Link className="md-card" href={href}>{eyebrow && <span className="md-card-eyebrow">{eyebrow}</span>}<span className="md-card-title">{title}<span aria-hidden="true">↗</span></span><div className="md-card-description">{children}</div></Link>;
}
