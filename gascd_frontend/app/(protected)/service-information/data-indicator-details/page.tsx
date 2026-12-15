import Layout from '@/components/common/layout/Layout';
import React from 'react';
import DataLinkCard from '@/components/data-components/DataLinkCard';
import {
  INDICATOR_GROUPS,
  getAllIndicators,
  getIndicatorsInGroup,
} from '@/lib/content';
import { renderInlineMarkdown } from '@/lib/markdown';

export default function DataIndicatorDetailsPage() {
  // Each card comes from the indicator's content file (content/indicators/)
  const indicators = getAllIndicators();

  return (
    <Layout
      title="Data indicator details - Get adult social care"
      autoSpaceMainContent={false}
      showLoginInformation={true}
      currentPage="data-indicator-details"
    >
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-two-thirds">
          <h1 className="govuk-heading-xl">Data indicator details</h1>
          <p className="govuk-body-l">
            This page lists all the data indicators (or metrics) used in the Get
            adult social care data service.
          </p>
          <p className="govuk-body-m">
            Use the links to view details on the data sources, how the data was
            collected and any limitations to consider when using the data.
          </p>
          {INDICATOR_GROUPS.map((group) => (
            <React.Fragment key={group.id}>
              <h2 className="govuk-heading-m govuk-!-margin-top-9">
                {group.heading}
              </h2>
              <ul className="gem-c-cards__list gem-c-cards__list--one-column">
                {getIndicatorsInGroup(indicators, group.id).map(
                  ({ slug, title, index }) => (
                    <DataLinkCard
                      key={slug}
                      label={
                        <span
                          dangerouslySetInnerHTML={{
                            __html: renderInlineMarkdown(index.label ?? title),
                          }}
                        />
                      }
                      sources={index.sources}
                      updateFrequency={index.updateFrequency}
                      limitations={index.limitationsApply}
                      url={`/help/${slug}`}
                    />
                  )
                )}
              </ul>
            </React.Fragment>
          ))}
        </div>
      </div>
    </Layout>
  );
}
