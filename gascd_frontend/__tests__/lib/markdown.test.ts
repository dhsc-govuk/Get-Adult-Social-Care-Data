import { renderInlineMarkdown, renderMarkdown } from '@/lib/markdown';

describe('renderMarkdown', () => {
  it('gives paragraphs, headings and lists their GOV.UK classes', () => {
    const html = renderMarkdown(
      '# Title\n\n## Section\n\n### Part\n\nSome text.\n\n- one\n- two\n\n1. first\n2. second'
    );
    expect(html).toContain('<h1 class="govuk-heading-xl">Title</h1>');
    expect(html).toContain('<h2 class="govuk-heading-m">Section</h2>');
    expect(html).toContain('<h3 class="govuk-heading-s">Part</h3>');
    expect(html).toContain('<p class="govuk-body">Some text.</p>');
    expect(html).toContain('<ul class="govuk-list govuk-list--bullet">');
    expect(html).toContain('<ol class="govuk-list govuk-list--number">');
    expect(html).toContain('<li>one</li>');
  });

  it('uses the paragraph class it is given', () => {
    expect(
      renderMarkdown('Daily', { paragraphClass: 'govuk-!-margin-top-0' })
    ).toBe('<p class="govuk-!-margin-top-0">Daily</p>\n');
  });

  it('refuses a heading level the pages have no style for', () => {
    expect(() => renderMarkdown('#### Too deep')).toThrow(
      'Heading level 4 is not supported'
    );
  });

  it('keeps an abbreviation written as HTML', () => {
    expect(
      renderMarkdown('The <abbr title="Local Authority">LA</abbr> total.')
    ).toContain('<abbr title="Local Authority">LA</abbr>');
  });

  describe('links', () => {
    it('are GOV.UK links that open in the same tab', () => {
      expect(
        renderMarkdown('[AbilityNet](https://mcmw.abilitynet.org.uk)')
      ).toContain(
        '<a href="https://mcmw.abilitynet.org.uk" class="govuk-link">AbilityNet</a>'
      );
    });

    it('open in a new tab where the link text says so', () => {
      expect(
        renderMarkdown('[ONS (opens in new tab)](https://www.ons.gov.uk)')
      ).toContain(
        '<a href="https://www.ons.gov.uk" class="govuk-link" target="_blank" rel="noreferrer noopener">ONS (opens in new tab)</a>'
      );
    });

    it('all open in a new tab on a page that asks for it, except email links', () => {
      const html = renderMarkdown(
        '[privacy policy](/privacy-policy) [the team](mailto:team@dhsc.gov.uk)',
        { linksInNewTab: true }
      );
      expect(html).toContain(
        'href="/privacy-policy" class="govuk-link" target="_blank"'
      );
      expect(html).toContain(
        '<a href="mailto:team@dhsc.gov.uk" class="govuk-link">the team</a>'
      );
    });

    it('show an email address without an underline', () => {
      expect(
        renderMarkdown('[team@dhsc.gov.uk](mailto:team@dhsc.gov.uk)')
      ).toContain('class="govuk-link govuk-link--no-underline"');
    });

    it('to pages in the service work under a base path', () => {
      vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/gascd');
      expect(renderMarkdown('[cookies](/cookies)')).toContain(
        'href="/gascd/cookies"'
      );
      vi.unstubAllEnvs();
    });
  });
});

describe('renderInlineMarkdown', () => {
  it('renders one line without a paragraph around it', () => {
    expect(
      renderInlineMarkdown('<abbr title="Local Authority">LA</abbr> funding')
    ).toBe('<abbr title="Local Authority">LA</abbr> funding');
  });
});
