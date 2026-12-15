import React from 'react';
import Markdown from '@/components/common/markdown/Markdown';
import { getPageContent } from '@/lib/content';

// Shown where the content file has {{data-labels-table}}
const DataLabelsTable: React.FC = () => (
  <table className="govuk-table" data-testid="data-labels-table">
    <caption className="govuk-visually-hidden">
      Data labels used in the{' '}
      <abbr title="Get Adult Social Care Data">GASCD</abbr> service and what
      each one means
    </caption>
    <thead className="govuk-table__head govuk-visually-hidden">
      <tr className="govuk-table__row">
        <th scope="col" className="govuk-table__header">
          Label
        </th>
        <th scope="col" className="govuk-table__header">
          What it means
        </th>
      </tr>
    </thead>
    <tbody className="govuk-table__body">
      <tr className="govuk-table__row">
        <td className="govuk-table__cell">
          <strong className="govuk-tag govuk-tag--green">Published data</strong>
        </td>
        <td className="govuk-table__cell">
          This data is public because it comes from public data sources. You can
          share it externally with anyone.
        </td>
      </tr>
      <tr className="govuk-table__row">
        <td className="govuk-table__cell">
          <strong className="govuk-tag govuk-tag--red">
            Not for sharing externally
          </strong>
        </td>
        <td className="govuk-table__cell">
          This data is only made available to you in{' '}
          <abbr title="Get Adult Social Care Data">GASCD</abbr> for your
          internal management purposes. Do not share outside your organisation
          or input into public-facing AI tools (where data may train AI models).
          Ensure your staff follow these restrictions.
        </td>
      </tr>
      <tr className="govuk-table__row">
        <td className="govuk-table__cell">
          <strong className="govuk-tag govuk-tag--blue">
            Share at your own discretion
          </strong>
        </td>
        <td className="govuk-table__cell">
          This section contains some of your organisation&apos;s own data
          reflected back to you. While DHSC safeguards it and never shares it
          with other providers, you own this data and can decide how to
          distribute it.
        </td>
      </tr>
    </tbody>
  </table>
);

// The text of this page is in content/pages/terms-of-use.md. Links on this
// page open in a new tab.
const TermsOfUse: React.FC = () => {
  return (
    <div className="govuk-grid-row">
      <div className="govuk-grid-column-two-thirds">
        <Markdown
          source={getPageContent('terms-of-use')}
          slots={{ 'data-labels-table': <DataLabelsTable /> }}
          linksInNewTab
        />
      </div>
    </div>
  );
};

export default TermsOfUse;
