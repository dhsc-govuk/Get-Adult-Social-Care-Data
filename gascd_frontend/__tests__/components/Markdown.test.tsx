import { render, screen } from '@testing-library/react';
import Markdown from '@/components/common/markdown/Markdown';

describe('Markdown', () => {
  it('shows the content with GOV.UK styles', () => {
    render(<Markdown source={'## Who we are\n\nA new service.'} />);

    expect(screen.getByRole('heading', { name: 'Who we are' })).toHaveClass(
      'govuk-heading-m'
    );
    expect(screen.getByText('A new service.')).toHaveClass('govuk-body');
  });

  it('shows a part kept in code where the content names it', () => {
    render(
      <Markdown
        source={'Before.\n\n{{labels}}\n\nAfter.'}
        slots={{ labels: <table data-testid="labels" /> }}
      />
    );

    const table = screen.getByTestId('labels');
    expect(
      screen.getByText('Before.').compareDocumentPosition(table) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      screen.getByText('After.').compareDocumentPosition(table) &
        Node.DOCUMENT_POSITION_PRECEDING
    ).toBeTruthy();
  });

  it('fails rather than dropping a part it has nothing to show for', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Markdown source={'{{missing}}'} />)).toThrow(
      'Nothing to show for "{{missing}}"'
    );
    error.mockRestore();
  });
});
