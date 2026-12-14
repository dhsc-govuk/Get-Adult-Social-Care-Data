import { notFound } from 'next/navigation';
import Layout from '@/components/common/layout/Layout';
import DataIndicatorDetails from '@/components/data-components/DataIndicatorDetails';
import { checkAllContent, getIndicator } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

type Props = {
  params: Promise<{ slug: string }>;
};

/**
 * Next.js calls this once, during the build, so an incomplete content file
 * fails the build. No page is built ahead of time: each needs a signed in user.
 */
export const generateStaticParams = () => {
  checkAllContent();
  return [];
};

// Paragraph spacing for text inside a summary list value
const toHtml = (markdown: string) =>
  renderMarkdown(markdown, { paragraphClass: 'govuk-!-margin-top-0' });

/**
 * The data indicator details page for every indicator. Its text comes from
 * the indicator's content file, `content/indicators/<slug>.md`.
 */
const DataIndicatorDetailsPage = async ({ params }: Props) => {
  const { slug } = await params;
  const indicator = getIndicator(slug);
  if (!indicator) notFound();

  return (
    <Layout
      title={indicator.title}
      showLoginInformation={false}
      backURL={indicator.backUrl}
      showBackLink
      currentPage={slug}
    >
      <DataIndicatorDetails
        title={indicator.title}
        whatThisMeasures={toHtml(indicator.whatThisMeasures)}
        source={toHtml(indicator.source)}
        updateFrequency={toHtml(indicator.updateFrequency)}
        methodology={toHtml(indicator.methodology)}
        limitations={toHtml(indicator.limitations)}
        dataDefinitions={
          indicator.dataDefinitions && toHtml(indicator.dataDefinitions)
        }
      />
    </Layout>
  );
};

export default DataIndicatorDetailsPage;
