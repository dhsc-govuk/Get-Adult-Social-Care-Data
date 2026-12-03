import {
  NAME_MAX_LENGTH,
  fullName,
  needsName,
  validateNameFields,
} from '@/lib/userName';

describe('validateNameFields', () => {
  it('trims and accepts both names', () => {
    expect(
      validateNameFields({ firstName: '  Ada ', lastName: ' Lovelace  ' })
    ).toEqual({
      values: { firstName: 'Ada', lastName: 'Lovelace' },
      errors: {},
    });
  });

  it('asks for each blank name', () => {
    expect(
      validateNameFields({ firstName: '   ', lastName: '' }).errors
    ).toEqual({
      firstName: 'Enter your first name',
      lastName: 'Enter your last name',
    });
    expect(
      validateNameFields({ firstName: 'Ada', lastName: ' ' }).errors
    ).toEqual({ lastName: 'Enter your last name' });
  });

  it('treats missing or non-string values as blank', () => {
    expect(validateNameFields(undefined).errors).toEqual({
      firstName: 'Enter your first name',
      lastName: 'Enter your last name',
    });
    expect(
      validateNameFields({ firstName: 42, lastName: ['x'] }).errors
    ).toEqual({
      firstName: 'Enter your first name',
      lastName: 'Enter your last name',
    });
  });

  it('rejects names over the maximum length', () => {
    const long = 'a'.repeat(NAME_MAX_LENGTH + 1);
    expect(
      validateNameFields({ firstName: long, lastName: long }).errors
    ).toEqual({
      firstName: `First name must be ${NAME_MAX_LENGTH} characters or less`,
      lastName: `Last name must be ${NAME_MAX_LENGTH} characters or less`,
    });
    const max = 'a'.repeat(NAME_MAX_LENGTH);
    expect(
      validateNameFields({ firstName: max, lastName: max }).errors
    ).toEqual({});
  });
});

describe('fullName', () => {
  it('joins first and last with a space', () => {
    expect(fullName(' Ada ', ' Lovelace ')).toBe('Ada Lovelace');
  });
});

describe('needsName', () => {
  it('asks LA users without a first name', () => {
    expect(needsName({ locationType: 'LA', firstName: null })).toBe(true);
    expect(needsName({ locationType: 'LA' })).toBe(true);
    expect(needsName({ locationType: 'LA', firstName: '  ' })).toBe(true);
  });

  it('does not ask LA users who have a name', () => {
    expect(needsName({ locationType: 'LA', firstName: 'Ada' })).toBe(false);
  });

  it('does not ask care provider users', () => {
    expect(needsName({ locationType: 'Care provider', firstName: null })).toBe(
      false
    );
    expect(
      needsName({ locationType: 'Care provider location', firstName: null })
    ).toBe(false);
    expect(needsName({ locationType: null })).toBe(false);
  });
});
