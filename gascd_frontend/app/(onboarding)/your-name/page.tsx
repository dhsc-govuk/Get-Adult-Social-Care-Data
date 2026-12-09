import Layout from '@/components/common/layout/Layout';
import YourNameForm from './YourNameForm';

export default function YourNamePage() {
  return (
    <Layout
      title="What is your name?"
      showLoginInformation={false}
      currentPage="your-name"
    >
      <div className="govuk-grid-row">
        <div className="govuk-grid-column-two-thirds">
          <YourNameForm />
        </div>
      </div>
    </Layout>
  );
}
