# Editing the text of the service

The files in this folder hold the text of:

- the data indicator details pages ("Find out how this is calculated"), in `indicators/`
- the accessibility statement, privacy notice and terms of use, in `pages/`

Changing a file here changes the page. No code needs to change.

Other text, such as chart titles, table captions and the cookies page, is still in the code. Ask a developer to change it.

## How to change text

1. Open the file on GitHub and select the pencil icon ("Edit this file").
2. Make the change. The "Preview" tab shows roughly how it will read.
3. Select "Commit changes", choose "Create a new branch" and open a pull request.
4. Say in the pull request what changed and why.
5. A developer reviews the pull request. Changes to the files in `pages/` also need sign-off from the owner of that page before they are merged.
6. Once merged, the change goes live with the next release (dev, then tst, then prd).

The pull request runs a check on the files. If a file is incomplete, the check fails and says which file and what is missing.

## Which file is which page

| File                               | Page                       |
| ---------------------------------- | -------------------------- |
| `indicators/<name>.md`             | `/help/<name>`             |
| `pages/accessibility-statement.md` | `/accessibility-statement` |
| `pages/privacy-policy.md`          | `/privacy-policy`          |
| `pages/terms-of-use.md`            | `/terms-of-use`            |

The name of an indicator file is the last part of the page's address. Charts and tables link to that address, so do not rename a file without a developer.

## Writing text

The files are written in Markdown.

| To show                              | Write                                                         |
| ------------------------------------ | ------------------------------------------------------------- |
| A paragraph                          | Text, with an empty line before and after                     |
| A bulleted list                      | A line starting `- ` for each item                            |
| A numbered list                      | A line starting `1. `, `2. ` and so on for each item          |
| A link                               | `[link text](https://www.example.com)`                        |
| A link to a page in the service      | `[cookies we use](/cookies)`                                  |
| A link that opens in a new tab       | End the link text with `(opens in new tab)`                   |
| An email link                        | `[name@dhsc.gov.uk](mailto:name@dhsc.gov.uk)`                 |
| An abbreviation                      | `<abbr title="Local Authority">LA</abbr>`                     |
| A line break in an address           | `<br>` at the end of the line                                 |
| A section heading (legal pages only) | `## Heading`, or `### Heading` for a heading within a section |

Styles are applied for you. Do not add class names.

## Data indicator details pages

Each file in `indicators/` starts with the page's details, between two `---` lines, then has one section for each row of the page.

```md
---
title: Children in need
backUrl: /topics/future-planning/children-in-need/data
index:
  group: future-planning
  order: 2
  sources: Department for Education
  updateFrequency: Yearly updates
  limitationsApply: true
---

## What this measures

The number of children and young people assessed as needing help.

## Source

[Children in need in England (opens in new tab)](https://www.example.com)

## Update frequency

Yearly

## Methodology

How the figure is worked out.

## Limitations

What to bear in mind when using the figure.

## Data definitions

Optional. Leave this section out if there are no definitions.
```

The details are:

| Field     | What it is                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`   | The heading of the page                                                                                                                                                              |
| `backUrl` | Where the "Back" link goes when the page is opened directly, for example from a bookmark. Otherwise it goes to the page the user came from. A page in the service, starting with `/` |
| `index`   | The indicator's card on the "Data indicator details" page. Leave `index` out and the indicator has no card                                                                           |

The fields of `index` are:

| Field              | What it is                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `group`            | The heading the card goes under: `care-provision`, `funding`, `population-needs`, `future-planning` or `quality-of-care` |
| `order`            | The card's position under that heading, lowest first. No two cards in a group can share a number                         |
| `label`            | Optional. The card's link text, if it should differ from `title`                                                         |
| `sources`          | The sources named on the card, for example `Capacity Tracker, Office for National Statistics`                            |
| `updateFrequency`  | The start of the card's last line, for example `Yearly updates`                                                          |
| `limitationsApply` | `true` shows "limitations apply". `false` shows "limitations might apply"                                                |

The section headings must be written exactly as above. All are needed except "Data definitions".

The "Sharing rules" row of the page is not in the file. It comes from the agreed sharing category for the indicator, which is held in the code.

### Adding an indicator

A new indicator needs a developer as well, to show its data and set its sharing category.

1. Agree the indicator's title and the last part of its address (for example `dementia-prevalence`) in the ticket for the new metric.
2. Add `indicators/<that name>.md`, copying an existing file.
3. The developer adds the rest. See [ADDING_A_METRIC.md](../ADDING_A_METRIC.md).

## Legal pages

Each file in `pages/` is the whole text of the page, starting with its heading as `# Heading`.

In `terms-of-use.md`, the line `{{data-labels-table}}` is where the table of data labels is shown. The table itself is in the code. Leave the line in place.

When the text of a legal page changes, update its "Last updated" or "last reviewed" date.

## For developers

- `src/lib/content.ts` reads and checks the files. `src/lib/markdown.ts` renders Markdown with GOV.UK classes.
- Every file is checked by `npm run build` and by the unit tests (`__tests__/lib/content.test.ts`), so an incomplete file fails the build.
- `app/(protected)/help/[slug]/page.tsx` is the one template for every indicator page.
