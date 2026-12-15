'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useStaticSearch } from 'fumadocs-core/search/client';
import { useOnChange } from 'fumadocs-core/utils/use-on-change';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
} from 'fumadocs-ui/components/dialog/search';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import type { SearchLink, SharedProps, TagItem } from 'fumadocs-ui/contexts/search';

export interface StaticSearchDialogProps extends SharedProps {
  api?: string;
  delayMs?: number;
  defaultTag?: string;
  tags?: TagItem[];
  allowClear?: boolean;
  links?: SearchLink[];
  footer?: ReactNode;
}

export function StaticSearchDialog({
  api = '/api/search',
  delayMs,
  defaultTag,
  tags = [],
  allowClear = false,
  links = [],
  footer,
  ...props
}: StaticSearchDialogProps) {
  const { locale } = useI18n();
  const [tag, setTag] = useState(defaultTag);
  const search = useStaticSearch({
    from: api,
    locale,
    tag,
    delayMs,
  });

  useOnChange(defaultTag, nextTag => {
    setTag(nextTag);
  });

  const defaultItems = useMemo(() => {
    if (links.length === 0) return null;
    return links.map(([name, link]) => ({
      type: 'page' as const,
      id: name,
      content: name,
      url: link,
    }));
  }, [links]);

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList defaultItems={defaultItems} />
        {(tags.length > 0 || footer) && (
          <SearchDialogFooter>
            {tags.length > 0 && (
              <TagsList tag={tag} onTagChange={setTag} allowClear={allowClear}>
                {tags.map(item => (
                  <TagsListItem key={item.value} value={item.value}>
                    {item.name}
                  </TagsListItem>
                ))}
              </TagsList>
            )}
            {footer}
          </SearchDialogFooter>
        )}
      </SearchDialogContent>
    </SearchDialog>
  );
}
