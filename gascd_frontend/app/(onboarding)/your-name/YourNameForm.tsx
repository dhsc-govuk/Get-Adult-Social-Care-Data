'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import { NAME_MAX_LENGTH, NameErrors, NameFields } from '@/lib/userName';
import ErrorSummary from '../../(protected)/manage-users/ErrorSummary';
import { saveName } from './actions';

const FIELDS: {
  field: keyof NameFields;
  id: string;
  label: string;
  autoComplete: string;
}[] = [
  {
    field: 'firstName',
    id: 'first-name',
    label: 'First name',
    autoComplete: 'given-name',
  },
  {
    field: 'lastName',
    id: 'last-name',
    label: 'Last name',
    autoComplete: 'family-name',
  },
];

const YourNameForm: React.FC = () => {
  const [fields, setFields] = useState<NameFields>({
    firstName: '',
    lastName: '',
  });
  const [errors, setErrors] = useState<NameErrors>({});
  const [serviceError, setServiceError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (hasErrors) errorSummaryRef.current?.focus();
  }, [errors]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setServiceError(undefined);
    startTransition(async () => {
      // Success redirects, so only errors come back
      const result = await saveName(fields);
      setErrors(result.errors);
      setServiceError(result.error);
    });
  };

  return (
    <>
      {hasErrors && (
        <ErrorSummary
          ref={errorSummaryRef}
          errors={FIELDS.filter(({ field }) => errors[field]).map(
            ({ field, id }) => [id, errors[field] as string]
          )}
        />
      )}

      <form noValidate onSubmit={submit}>
        <div className="govuk-form-group">
          <fieldset className="govuk-fieldset">
            <legend className="govuk-fieldset__legend govuk-fieldset__legend--l">
              <h1 className="govuk-fieldset__heading">What is your name?</h1>
            </legend>

            {FIELDS.map(({ field, id, label, autoComplete }) => (
              <div
                key={field}
                className={`govuk-form-group ${errors[field] ? 'govuk-form-group--error' : ''}`}
              >
                <label className="govuk-label" htmlFor={id}>
                  {label}
                </label>
                {errors[field] && (
                  <p id={`${id}-error`} className="govuk-error-message">
                    <span className="govuk-visually-hidden">Error:</span>{' '}
                    {errors[field]}
                  </p>
                )}
                <input
                  className={`govuk-input govuk-!-width-one-half ${errors[field] ? 'govuk-input--error' : ''}`}
                  id={id}
                  name={field}
                  type="text"
                  autoComplete={autoComplete}
                  spellCheck={false}
                  maxLength={NAME_MAX_LENGTH}
                  value={fields[field]}
                  onChange={(event) =>
                    setFields({ ...fields, [field]: event.target.value })
                  }
                  aria-describedby={errors[field] ? `${id}-error` : undefined}
                />
              </div>
            ))}
          </fieldset>
        </div>

        {serviceError && (
          <p className="govuk-error-message" role="alert">
            <span className="govuk-visually-hidden">Error:</span> {serviceError}
          </p>
        )}
        <button
          type="submit"
          className="govuk-button"
          data-module="govuk-button"
          disabled={isPending}
        >
          Continue
        </button>
      </form>
    </>
  );
};

export default YourNameForm;
