import React from 'react';
import { MarkdownOptions, renderMarkdown } from '@/lib/markdown';

type Props = MarkdownOptions & {
  /** Markdown from a content file in `content/` */
  source: string;
  /**
   * Parts of the page that stay in code, such as a table. Each is shown where
   * the content file has its name on a line of its own, as `{{name}}`.
   */
  slots?: Record<string, React.ReactNode>;
};

const SLOT_PATTERN = /^\{\{([a-z-]+)\}\}$/m;

/**
 * Shows the Markdown of a content file with GOV.UK styles. The content comes
 * from files in this repo, reviewed in a pull request, never from users.
 */
const Markdown: React.FC<Props> = ({ source, slots = {}, ...options }) => {
  // Split on the slot lines: [markdown, slot name, markdown, slot name...]
  const parts = source.split(SLOT_PATTERN);

  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 1) {
          if (!(part in slots)) {
            throw new Error(`Nothing to show for "{{${part}}}" in the content`);
          }
          return <React.Fragment key={index}>{slots[part]}</React.Fragment>;
        }
        return (
          <div
            key={index}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(part, options) }}
          />
        );
      })}
    </>
  );
};

export default Markdown;
