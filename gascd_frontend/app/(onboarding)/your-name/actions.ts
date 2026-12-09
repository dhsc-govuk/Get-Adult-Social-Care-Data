'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth, authDB } from '@/lib/auth';
import { getCurrentUser } from '@/lib/permissions';
import { NameErrors, fullName, validateNameFields } from '@/lib/userName';
import logger from '@/utils/logger';

export type SaveNameResult = { errors: NameErrors; error?: string };

export async function saveName(fields: unknown): Promise<SaveNameResult> {
  // The user always comes from the session, never from the client
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const { values, errors } = validateNameFields(fields);
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  try {
    // firstName / lastName are input:false, so they can't go through updateUser
    await authDB
      .updateTable('user')
      .set({
        firstName: values.firstName,
        lastName: values.lastName,
        registeredName: fullName(values.firstName, values.lastName),
        updatedAt: new Date(),
      })
      .where('id', '=', user.id)
      .execute();
  } catch (error) {
    logger.error('Could not save user name', {
      userid: user.id,
      error: (error as Error).message,
    });
    return {
      errors: {},
      error:
        'Sorry, there is a problem with the service. Please try again later.',
    };
  }
  logger.info('User name saved', { userid: user.id });

  // Refresh the session cookie cache so the onboarding gate sees the new name
  await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });

  redirect('/home');
}
