import {
  INDICATOR_GROUPS,
  checkAllContent,
  getAllIndicators,
  getIndicator,
  getIndicatorsInGroup,
  getPageContent,
  parseIndicator,
} from '@/lib/content';

const file = (details: string, body: string) => `---\n${details}\n---\n${body}`;

const DETAILS = 'title: Population size\nbackUrl: /topics/population/data';
const BODY = [
  '## What this measures',
  'The estimated number of people.',
  '## Source',
  '[ONS (opens in new tab)](https://www.ons.gov.uk)',
  '## Update frequency',
  'Yearly',
  '## Methodology',
  'Mid-year estimates.',
  '## Limitations',
  'These are estimates.',
].join('\n\n');

describe('content files', () => {
  it('are all complete', () => {
    expect(() => checkAllContent()).not.toThrow();
  });

  it('give every indicator group at least one card', () => {
    const indicators = getAllIndicators();
    INDICATOR_GROUPS.forEach((group) => {
      expect(
        getIndicatorsInGroup(indicators, group.id).length,
        group.id
      ).toBeGreaterThan(0);
    });
  });

  it('list the cards of a group in their set order', () => {
    const cards = getIndicatorsInGroup(getAllIndicators(), 'care-provision');
    expect(cards[0].slug).toBe('beds-per-100000-adult-population');
    expect(cards.map((card) => card.index.order)).toEqual(
      cards.map((card) => card.index.order).sort((a, b) => a - b)
    );
  });
});

describe('getIndicator', () => {
  it('reads an indicator by the last part of its address', () => {
    const indicator = getIndicator('population-size');
    expect(indicator?.title).toBe('Population size');
    expect(indicator?.index?.group).toBe('population-needs');
    expect(indicator?.source).toContain('(opens in new tab)');
  });

  it('returns nothing where there is no file', () => {
    expect(getIndicator('not-a-real-indicator')).toBeUndefined();
  });

  it('does not read outside the indicators folder', () => {
    expect(getIndicator('../pages/terms-of-use')).toBeUndefined();
  });
});

describe('parseIndicator', () => {
  it('reads the details and each section', () => {
    const indicator = parseIndicator('population-size', file(DETAILS, BODY));
    expect(indicator.title).toBe('Population size');
    expect(indicator.backUrl).toBe('/topics/population/data');
    expect(indicator.updateFrequency).toBe('Yearly');
    expect(indicator.dataDefinitions).toBeUndefined();
    expect(indicator.index).toBeUndefined();
  });

  it('reads a file saved with Windows line endings', () => {
    const windows = file(DETAILS, BODY).replace(/\n/g, '\r\n');
    expect(parseIndicator('population-size', windows).methodology).toBe(
      'Mid-year estimates.'
    );
  });

  it.each([
    ['a missing title', file('backUrl: /home', BODY), '"title" is missing'],
    [
      'a back link outside the service',
      file('title: A\nbackUrl: https://example.com', BODY),
      '"backUrl" must be a page in this service',
    ],
    [
      'a misspelt field',
      file(`${DETAILS}\nbackURL: /home`, BODY),
      'unknown field "backURL"',
    ],
    [
      'a missing section',
      file(DETAILS, BODY.replace('## Limitations', '## Limitation')),
      'unknown heading "## Limitation"',
    ],
    [
      'a section left out',
      file(DETAILS, BODY.split('## Limitations')[0]),
      '"## Limitations" is missing',
    ],
    [
      'a section with no text',
      file(DETAILS, `${BODY}\n\n## Data definitions\n`),
      '"## Data definitions" has no text',
    ],
    [
      'an index card in a group that does not exist',
      file(
        `${DETAILS}\nindex:\n  group: finance\n  order: 1\n  sources: ONS\n  updateFrequency: Yearly updates\n  limitationsApply: true`,
        BODY
      ),
      'index "group" must be one of',
    ],
    ['no details', BODY, 'must start with the page details'],
  ])('rejects %s', (_, content, message) => {
    expect(() => parseIndicator('population-size', content)).toThrow(message);
  });
});

describe('getPageContent', () => {
  it('reads a legal page, starting with its heading', () => {
    expect(getPageContent('privacy-policy')).toMatch(/^# Our privacy notice/);
  });

  it('keeps the place of the data labels table in the terms of use', () => {
    expect(getPageContent('terms-of-use')).toContain(
      '\n{{data-labels-table}}\n'
    );
  });
});
