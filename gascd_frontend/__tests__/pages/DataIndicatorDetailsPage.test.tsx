import { render, screen } from '@testing-library/react';
import DataIndicatorDetailsPage from '../../app/(protected)/help/[slug]/page';

const mockPathname = vi.fn(() => '/help/population-size');
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
  useRouter: () => ({ back: vi.fn() }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const renderPage = async (slug: string) => {
  mockPathname.mockReturnValue(`/help/${slug}`);
  render(await DataIndicatorDetailsPage({ params: Promise.resolve({ slug }) }));
};

describe('data indicator details page', () => {
  it("shows the indicator's content file", async () => {
    await renderPage('population-size');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Population size' })
    ).toBeInTheDocument();
    expect(screen.getByText('What this measures')).toBeInTheDocument();
    expect(screen.getByText('Yearly')).toBeInTheDocument();
    expect(document.title).toContain('Population size');
  });

  it('opens the source in a new tab', async () => {
    await renderPage('population-size');

    const source = screen.getByRole('link', {
      name: /Office for National Statistics.*opens in new tab/,
    });
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveClass('govuk-link');
  });

  it('links back to the page set in the content file when there is no previous page', async () => {
    await renderPage('children-in-need');

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/topics/future-planning/children-in-need/data'
    );
  });

  it('shows the sharing rules for the indicator', async () => {
    await renderPage('percentage-beds-occupied');

    expect(screen.getByTestId('sharing-rules-row').textContent).toContain(
      'Not for sharing externally'
    );
  });

  it('shows data definitions only where the content file has them', async () => {
    await renderPage('children-in-need');
    expect(screen.getByText('Data definitions')).toBeInTheDocument();
  });

  it('leaves data definitions out where the content file has none', async () => {
    await renderPage('population-size');
    expect(screen.queryByText('Data definitions')).not.toBeInTheDocument();
  });

  it('is not found for an indicator with no content file', async () => {
    await expect(renderPage('not-a-real-indicator')).rejects.toThrow(
      'NEXT_NOT_FOUND'
    );
  });
});
