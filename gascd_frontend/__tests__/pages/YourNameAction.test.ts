import { saveName } from '../../app/(onboarding)/your-name/actions';
import { getCurrentUser } from '@/lib/permissions';
import { auth, authDB } from '@/lib/auth';
import { redirect } from 'next/navigation';

vi.mock('server-only', () => ({ default: vi.fn() }));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/permissions', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/utils/logger', () => ({
  default: { info: vi.fn(), error: vi.fn() },
}));

const query = {
  set: vi.fn(),
  where: vi.fn(),
  execute: vi.fn(),
};
vi.mock('@/lib/auth', () => ({
  auth: { api: { getSession: vi.fn() } },
  authDB: { updateTable: vi.fn() },
}));

// Like Next, redirect never returns
class Redirect extends Error {
  constructor(public url: string) {
    super(`redirect ${url}`);
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(redirect).mockImplementation((url: string) => {
    throw new Redirect(url);
  });
  vi.mocked(getCurrentUser).mockResolvedValue({ id: 'user-1' } as any);
  vi.mocked(authDB.updateTable).mockReturnValue(query as any);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.execute.mockResolvedValue([]);
});

describe('saveName', () => {
  it('saves the trimmed names and full name for the signed-in user', async () => {
    await expect(
      saveName({ firstName: ' Ada ', lastName: ' Lovelace ', id: 'other-user' })
    ).rejects.toThrow('redirect /home');

    expect(authDB.updateTable).toHaveBeenCalledWith('user');
    expect(query.set).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      registeredName: 'Ada Lovelace',
      updatedAt: expect.any(Date),
    });
    // The id always comes from the session, never the form
    expect(query.where).toHaveBeenCalledWith('id', '=', 'user-1');
    // The session cookie cache is refreshed so the gate sees the name
    expect(auth.api.getSession).toHaveBeenCalledWith(
      expect.objectContaining({ query: { disableCookieCache: true } })
    );
  });

  it('returns errors and saves nothing when a name is blank', async () => {
    const result = await saveName({ firstName: 'Ada', lastName: '  ' });

    expect(result).toEqual({ errors: { lastName: 'Enter your last name' } });
    expect(authDB.updateTable).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('sends users without a session to sign in', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(undefined);

    await expect(
      saveName({ firstName: 'Ada', lastName: 'Lovelace' })
    ).rejects.toThrow('redirect /login');
    expect(authDB.updateTable).not.toHaveBeenCalled();
  });

  it('reports a service error when the update fails', async () => {
    query.execute.mockRejectedValue(new Error('db down'));

    const result = await saveName({ firstName: 'Ada', lastName: 'Lovelace' });

    expect(result.error).toMatch(/problem with the service/);
    expect(redirect).not.toHaveBeenCalled();
  });
});
