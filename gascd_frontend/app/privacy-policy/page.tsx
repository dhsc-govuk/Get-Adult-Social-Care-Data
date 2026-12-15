import React from 'react';
import Layout from '@/components/common/layout/Layout';
import Markdown from '@/components/common/markdown/Markdown';
import { getPageContent } from '@/lib/content';

// The text of this page is in content/pages/privacy-policy.md
const PrivacyPage = () => {
  return (
    <>
      <Layout
        title="Privacy notice"
        showLoginInformation={false}
        currentPage="privacy-policy"
        showNavBar={false}
      >
        <div className="govuk-grid-row">
          <div className="govuk-grid-column-two-thirds">
            <Markdown source={getPageContent('privacy-policy')} />
          </div>
        </div>
      </Layout>
    </>
  );
};

export default PrivacyPage;
