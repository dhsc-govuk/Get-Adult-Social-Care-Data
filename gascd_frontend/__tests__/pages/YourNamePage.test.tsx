import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import YourNamePage from '../../app/(onboarding)/your-name/page';
import { saveName } from '../../app/(onboarding)/your-name/actions';

vi.mock('../../app/(onboarding)/your-name/actions', () => ({
  saveName: vi.fn(),
}));

describe('YourNamePage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('renders the question and name inputs', () => {
    render(<YourNamePage />);

    expect(
      screen.getByRole('heading', { name: 'What is your name?' })
    ).toBeInTheDocument();
    const first = screen.getByLabelText('First name');
    const last = screen.getByLabelText('Last name');
    expect(first).toHaveAttribute('autocomplete', 'given-name');
    expect(last).toHaveAttribute('autocomplete', 'family-name');
    expect(first).toHaveAttribute('spellcheck', 'false');
    expect(first).toHaveAttribute('maxlength', '100');
  });

  it('sends the names and shows the errors that come back', async () => {
    vi.mocked(saveName).mockResolvedValue({
      errors: {
        firstName: 'Enter your first name',
        lastName: 'Enter your last name',
      },
    });
    render(<YourNamePage />);

    fireEvent.change(screen.getByLabelText('First name'), {
      target: { value: ' ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() =>
      expect(screen.getByText('There is a problem')).toBeInTheDocument()
    );
    expect(saveName).toHaveBeenCalledWith({ firstName: ' ', lastName: '' });
    expect(
      screen.getByRole('link', { name: 'Enter your first name' })
    ).toHaveAttribute('href', '#first-name');
    expect(screen.getByLabelText(/First name/)).toHaveAttribute(
      'aria-describedby',
      'first-name-error'
    );
  });
});
