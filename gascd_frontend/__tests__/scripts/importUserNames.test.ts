import { namesForRow } from '../../scripts/importUserNames';

describe('namesForRow', () => {
  it('uses name when first and last are not given', () => {
    expect(namesForRow({ name: ' Ada Lovelace ' })).toEqual({
      ok: true,
      names: { name: 'Ada Lovelace', firstName: null, lastName: null },
    });
    expect(
      namesForRow({ name: 'Ada Lovelace', first_name: '', last_name: ' ' })
    ).toEqual({
      ok: true,
      names: { name: 'Ada Lovelace', firstName: null, lastName: null },
    });
  });

  it('builds name from first and last, which win over name', () => {
    const expected = {
      ok: true,
      names: { name: 'Ada Lovelace', firstName: 'Ada', lastName: 'Lovelace' },
    };
    expect(namesForRow({ first_name: ' Ada', last_name: 'Lovelace ' })).toEqual(
      expected
    );
    expect(
      namesForRow({
        name: 'Someone Else',
        first_name: 'Ada',
        last_name: 'Lovelace',
      })
    ).toEqual(expected);
  });

  it('refuses only one of first and last', () => {
    expect(namesForRow({ name: 'Ada Lovelace', first_name: 'Ada' })).toEqual({
      ok: false,
      error: 'first_name and last_name must both be given',
    });
    expect(namesForRow({ last_name: 'Lovelace' }).ok).toBe(false);
  });

  it('refuses a row with no name at all', () => {
    expect(namesForRow({})).toEqual({
      ok: false,
      error: 'missing name (or first_name and last_name)',
    });
    expect(namesForRow({ name: '  ' }).ok).toBe(false);
  });
});
