import { Marked, Tokens } from 'marked';
import { withBasePath } from '@/lib/basePath';

/**
 * Renders the Markdown in the content files (`content/`) to HTML that uses the
 * GOV.UK Design System classes, so editors write plain Markdown and never
 * class names. See content/README.md for what editors can write.
 */

export type MarkdownOptions = {
  /** Class for paragraphs. Summary list values use their own spacing */
  paragraphClass?: string;
  /** Opens every link except email links in a new tab */
  linksInNewTab?: boolean;
};

const NEW_TAB_TEXT = '(opens in new tab)';

const HEADING_CLASSES: Record<number, string> = {
  1: 'govuk-heading-xl',
  2: 'govuk-heading-m',
  3: 'govuk-heading-s',
};

const escapeAttribute = (value: string) =>
  value.replace(/&(?!amp;)/g, '&amp;').replace(/"/g, '&quot;');

const createMarked = ({
  paragraphClass = 'govuk-body',
  linksInNewTab = false,
}: MarkdownOptions) =>
  new Marked({
    renderer: {
      paragraph({ tokens }: Tokens.Paragraph) {
        return `<p class="${paragraphClass}">${this.parser.parseInline(tokens)}</p>\n`;
      },
      heading({ tokens, depth }: Tokens.Heading) {
        const headingClass = HEADING_CLASSES[depth];
        if (!headingClass) {
          throw new Error(`Heading level ${depth} is not supported`);
        }
        return `<h${depth} class="${headingClass}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      list(token: Tokens.List) {
        const tag = token.ordered ? 'ol' : 'ul';
        const modifier = token.ordered ? 'number' : 'bullet';
        const items = token.items.map((item) => this.listitem(item)).join('');
        return `<${tag} class="govuk-list govuk-list--${modifier}">\n${items}</${tag}>\n`;
      },
      link({ href, tokens }: Tokens.Link) {
        const text = this.parser.parseInline(tokens);
        const isEmail = href.startsWith('mailto:');
        // An email address shown as the link text has no underline, as
        // elsewhere in the service
        const linkClass =
          isEmail && text.includes('@')
            ? 'govuk-link govuk-link--no-underline'
            : 'govuk-link';
        const newTab =
          text.includes(NEW_TAB_TEXT) || (linksInNewTab && !isEmail);
        const url = href.startsWith('/') ? withBasePath(href) : href;
        return `<a href="${escapeAttribute(url)}" class="${linkClass}"${
          newTab ? ' target="_blank" rel="noreferrer noopener"' : ''
        }>${text}</a>`;
      },
    },
  });

export const renderMarkdown = (
  source: string,
  options: MarkdownOptions = {}
): string => createMarked(options).parse(source, { async: false });

/** For one line of text, such as a card label: no surrounding paragraph */
export const renderInlineMarkdown = (source: string): string =>
  createMarked({}).parseInline(source, { async: false });
