import React from 'react';
import Layout from '@/components/common/layout/Layout';
import Markdown from '@/components/common/markdown/Markdown';
import { getPageContent } from '@/lib/content';

// The text of this page is in content/pages/accessibility-statement.md
const AccessibilityStatementPage: React.FC = () => {
  return (
    <>
      <Layout
        title="Accessibility statement"
        showLoginInformation={false}
        currentPage="accessibility-statement"
        showNavBar={false}
      >
        <div className="govuk-grid-row">
          <div className="govuk-grid-column-two-thirds">
            <Markdown source={getPageContent('accessibility-statement')} />
          </div>
        </div>
      </Layout>
    </>
  );
};

export default AccessibilityStatementPage;
