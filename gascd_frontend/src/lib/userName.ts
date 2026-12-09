import { LA_USER_TYPE } from '@/constants';

// The longest first or last name we accept
export const NAME_MAX_LENGTH = 100;

export type NameFields = { firstName: string; lastName: string };
export type NameErrors = Partial<Record<keyof NameFields, string>>;

/** The full name kept in registeredName: "first last", trimmed. */
export const fullName = (firstName: string, lastName: string) =>
  `${firstName.trim()} ${lastName.trim()}`.trim();

const fieldError = (value: string, label: 'first' | 'last') => {
  if (!value) return `Enter your ${label} name`;
  if (value.length > NAME_MAX_LENGTH) {
    const capitalised = label === 'first' ? 'First' : 'Last';
    return `${capitalised} name must be ${NAME_MAX_LENGTH} characters or less`;
  }
  return undefined;
};

/**
 * Trims and checks the "What is your name?" answers. Values come from the
 * client, so anything that is not a string counts as blank.
 */
export function validateNameFields(input: unknown): {
  values: NameFields;
  errors: NameErrors;
} {
  const raw = (input ?? {}) as Record<string, unknown>;
  const values: NameFields = {
    firstName: typeof raw.firstName === 'string' ? raw.firstName.trim() : '',
    lastName: typeof raw.lastName === 'string' ? raw.lastName.trim() : '',
  };
  const errors: NameErrors = {};
  const firstError = fieldError(values.firstName, 'first');
  const lastError = fieldError(values.lastName, 'last');
  if (firstError) errors.firstName = firstError;
  if (lastError) errors.lastName = lastError;
  return { values, errors };
}

/**
 * LA users sign themselves up through One Login, which only gives us their
 * email, so they are asked their name on first sign-in. Care provider names
 * come from CQC data, so they are not asked.
 */
export const needsName = (user: {
  locationType?: string | null;
  firstName?: string | null;
}) => user.locationType === LA_USER_TYPE && !user.firstName?.trim();
