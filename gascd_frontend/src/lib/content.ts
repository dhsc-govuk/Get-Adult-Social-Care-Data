import fs from 'fs';
import path from 'path';
import { parse } from 'yaml';
import { renderMarkdown } from '@/lib/markdown';

/**
 * Reads the content files in `content/`, which hold the text of the data
 * indicator details pages and the legal pages so it can be edited without
 * changing code. See content/README.md for the file format.
 *
 * Every file is checked as it is read. The build and the unit tests read them
 * all (`checkAllContent`), so an incomplete file fails the build rather than
 * showing a broken page.
 */

const CONTENT_DIR = path.join(process.cwd(), 'content');
const INDICATORS_DIR = path.join(CONTENT_DIR, 'indicators');
const PAGES_DIR = path.join(CONTENT_DIR, 'pages');

/** The groups on the data indicator details index, in the order shown */
export const INDICATOR_GROUPS = [
  { id: 'care-provision', heading: 'Care provision data indicators' },
  { id: 'funding', heading: 'Funding data indicators' },
  { id: 'population-needs', heading: 'Population needs data indicators' },
  { id: 'future-planning', heading: 'Future planning data indicators' },
  { id: 'quality-of-care', heading: 'Quality of care data indicators' },
] as const;

export type IndicatorGroupId = (typeof INDICATOR_GROUPS)[number]['id'];

/** The `## ` headings of an indicator file, in the order shown on its page */
const INDICATOR_SECTIONS = {
  'What this measures': 'whatThisMeasures',
  Source: 'source',
  'Update frequency': 'updateFrequency',
  Methodology: 'methodology',
  Limitations: 'limitations',
  'Data definitions': 'dataDefinitions',
} as const;

type IndicatorSection =
  (typeof INDICATOR_SECTIONS)[keyof typeof INDICATOR_SECTIONS];

const OPTIONAL_SECTIONS: IndicatorSection[] = ['dataDefinitions'];

export type IndicatorIndexEntry = {
  group: IndicatorGroupId;
  /** Position within the group, lowest first */
  order: number;
  /** Card label, where it differs from the page title */
  label?: string;
  sources: string;
  updateFrequency: string;
  limitationsApply: boolean;
};

export type Indicator = {
  /** The file name, and the page's address: `/help/<slug>` */
  slug: string;
  title: string;
  backUrl: string;
  /** Its card on the data indicator details index. Left out, it has no card */
  index?: IndicatorIndexEntry;
  /** Each section is Markdown */
  whatThisMeasures: string;
  source: string;
  updateFrequency: string;
  methodology: string;
  limitations: string;
  dataDefinitions?: string;
};

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

const checkKeys = (
  object: Record<string, unknown>,
  allowed: string[],
  where: string
) => {
  const unknown = Object.keys(object).filter((key) => !allowed.includes(key));
  if (unknown.length) {
    throw new Error(
      `${where}: unknown field "${unknown.join('", "')}". Allowed fields: ${allowed.join(', ')}`
    );
  }
};

const parseIndexEntry = (index: unknown, where: string) => {
  if (typeof index !== 'object' || index === null) {
    throw new Error(`${where}: "index" must be a group of fields`);
  }
  const entry = index as Record<string, unknown>;
  checkKeys(
    entry,
    [
      'group',
      'order',
      'label',
      'sources',
      'updateFrequency',
      'limitationsApply',
    ],
    `${where} index`
  );

  const groupIds: string[] = INDICATOR_GROUPS.map((group) => group.id);
  if (!groupIds.includes(entry.group as string)) {
    throw new Error(
      `${where}: index "group" must be one of ${groupIds.join(', ')}`
    );
  }
  if (typeof entry.order !== 'number') {
    throw new Error(`${where}: index "order" must be a number`);
  }
  if (entry.label !== undefined && !isText(entry.label)) {
    throw new Error(`${where}: index "label" must be text`);
  }
  if (!isText(entry.sources)) {
    throw new Error(`${where}: index "sources" is missing`);
  }
  if (!isText(entry.updateFrequency)) {
    throw new Error(`${where}: index "updateFrequency" is missing`);
  }
  if (typeof entry.limitationsApply !== 'boolean') {
    throw new Error(`${where}: index "limitationsApply" must be true or false`);
  }
  return entry as IndicatorIndexEntry;
};

/** Reads one indicator file's text, throwing if anything is missing or wrong */
export const parseIndicator = (slug: string, file: string): Indicator => {
  const where = `content/indicators/${slug}.md`;
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      `${where}: the file name may only use lower case letters, numbers and hyphens`
    );
  }

  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(
    file.replace(/\r\n/g, '\n')
  );
  if (!match) {
    throw new Error(
      `${where}: must start with the page details between two "---" lines`
    );
  }

  const details = parse(match[1]) as Record<string, unknown> | null;
  if (typeof details !== 'object' || details === null) {
    throw new Error(`${where}: the page details are empty`);
  }
  checkKeys(details, ['title', 'backUrl', 'index'], where);
  if (!isText(details.title)) throw new Error(`${where}: "title" is missing`);
  if (!isText(details.backUrl) || !details.backUrl.startsWith('/')) {
    throw new Error(
      `${where}: "backUrl" must be a page in this service, starting with "/"`
    );
  }

  // Split on the "## " headings: [text before, heading, text, heading, text...]
  const [before, ...parts] = match[2].split(/^## +(.+?) *$/m);
  if (before.trim()) {
    throw new Error(`${where}: text found before the first "## " heading`);
  }

  const sections: Partial<Record<IndicatorSection, string>> = {};
  for (let i = 0; i < parts.length; i += 2) {
    const heading = parts[i];
    const section =
      INDICATOR_SECTIONS[heading as keyof typeof INDICATOR_SECTIONS];
    if (!section) {
      throw new Error(
        `${where}: unknown heading "## ${heading}". Allowed headings: ${Object.keys(INDICATOR_SECTIONS).join(', ')}`
      );
    }
    if (section in sections) {
      throw new Error(`${where}: "## ${heading}" appears more than once`);
    }
    if (!parts[i + 1].trim()) {
      throw new Error(`${where}: "## ${heading}" has no text`);
    }
    sections[section] = parts[i + 1].trim();
  }

  Object.entries(INDICATOR_SECTIONS).forEach(([heading, section]) => {
    if (!(section in sections) && !OPTIONAL_SECTIONS.includes(section)) {
      throw new Error(`${where}: "## ${heading}" is missing`);
    }
  });

  return {
    slug,
    title: details.title,
    backUrl: details.backUrl,
    ...(details.index !== undefined && {
      index: parseIndexEntry(details.index, where),
    }),
    ...(sections as Pick<Indicator, IndicatorSection>),
  };
};

export const getIndicatorSlugs = (): string[] =>
  fs
    .readdirSync(INDICATORS_DIR)
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.slice(0, -'.md'.length))
    .sort();

/** The indicator for a `/help/<slug>` page, or nothing if there is no file */
export const getIndicator = (slug: string): Indicator | undefined => {
  // Also keeps a slug from the address bar from reaching outside the folder
  if (!SLUG_PATTERN.test(slug)) return undefined;
  const filePath = path.join(INDICATORS_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return undefined;
  return parseIndicator(slug, fs.readFileSync(filePath, 'utf8'));
};

export const getAllIndicators = (): Indicator[] =>
  getIndicatorSlugs().map((slug) =>
    parseIndicator(
      slug,
      fs.readFileSync(path.join(INDICATORS_DIR, `${slug}.md`), 'utf8')
    )
  );

export type IndexedIndicator = Indicator & { index: IndicatorIndexEntry };

/** The indicators with a card in a group of the index, in the order shown */
export const getIndicatorsInGroup = (
  indicators: Indicator[],
  group: IndicatorGroupId
): IndexedIndicator[] =>
  indicators
    .filter(
      (indicator): indicator is IndexedIndicator =>
        indicator.index?.group === group
    )
    .sort((a, b) => a.index.order - b.index.order);

/**
 * The legal pages, each with the parts of it that stay in code. The content
 * file marks where each part goes with its name on a line of its own, as
 * `{{name}}`.
 */
const PAGE_SLOTS = {
  'accessibility-statement': [],
  'privacy-policy': [],
  'terms-of-use': ['data-labels-table'],
} as const satisfies Record<string, readonly string[]>;

export type PageName = keyof typeof PAGE_SLOTS;

/** The Markdown of a legal page, from `content/pages/<name>.md` */
export const getPageContent = (name: PageName): string => {
  const where = `content/pages/${name}.md`;
  const content = fs
    .readFileSync(path.join(PAGES_DIR, `${name}.md`), 'utf8')
    .replace(/\r\n/g, '\n');
  if (!/^# .+/.test(content)) {
    throw new Error(
      `${where}: must start with the page heading, as "# Heading"`
    );
  }

  const expected: readonly string[] = PAGE_SLOTS[name];
  const found = [...content.matchAll(/\{\{(.*?)\}\}/g)].map((m) => m[1]);
  const unknown = found.filter((slot) => !expected.includes(slot));
  if (unknown.length) {
    throw new Error(`${where}: unknown "{{${unknown[0]}}}"`);
  }
  expected.forEach((slot) => {
    const lines = content.split('\n').filter((l) => l === `{{${slot}}}`);
    if (lines.length !== 1) {
      throw new Error(
        `${where}: "{{${slot}}}" must appear once, on a line of its own`
      );
    }
  });
  return content;
};

/**
 * Reads and renders every content file, throwing at the first problem. Run by
 * the build (see `app/(protected)/help/[slug]/page.tsx`) and the unit tests.
 */
export const checkAllContent = (): void => {
  const indicators = getAllIndicators();
  indicators.forEach((indicator) => {
    Object.keys(INDICATOR_SECTIONS).forEach((heading) => {
      const section =
        indicator[
          INDICATOR_SECTIONS[heading as keyof typeof INDICATOR_SECTIONS]
        ];
      if (section) renderMarkdown(section);
    });
  });

  // Two cards with the same position would be shown in an unpredictable order
  INDICATOR_GROUPS.forEach((group) => {
    const orders = getIndicatorsInGroup(indicators, group.id).map(
      (indicator) => indicator.index.order
    );
    const repeated = orders.find((order, i) => orders.indexOf(order) !== i);
    if (repeated !== undefined) {
      throw new Error(
        `content/indicators: more than one indicator in "${group.id}" has index order ${repeated}`
      );
    }
  });

  (Object.keys(PAGE_SLOTS) as PageName[]).forEach((name) =>
    renderMarkdown(getPageContent(name))
  );
};
