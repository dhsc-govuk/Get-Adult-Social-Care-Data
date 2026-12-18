import { BetterAuthOptions, betterAuth, boolean } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { logLogoutEvent } from './authHooks';
import { activateInvitedGrants } from './accessGrantActivation';
import { getOAuthConfig } from './authPlugins';
import { comparatorGroupsPlugin } from './comparatorGroupsPlugin';
import { nextCookies } from 'better-auth/next-js';
import logger from '@/utils/logger';
import { msdialect } from './authDatabase';
import { admin, customSession, lastLoginMethod } from 'better-auth/plugins';
import { Kysely } from 'kysely';
import { authRateLimitOptions, AUTH_IP_HEADER } from './auth-rate-limit';
import { withBasePath } from './basePath';
import { loadUserAccess, locationFieldsFromAccess } from './userAccess';
import {
  LA_DOMAIN_REJECTED_ERROR,
  laSignupBeforeCreateHook,
  recordLaSelfServiceGrant,
} from './la-signup';

// Export a connection to the user db for usage elsewhere
// (re-uses the same connection pool set up in the dialect)
export const authDB = new Kysely<any>({ dialect: msdialect });

const options = {
  basePath: (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + '/api/auth',
  rateLimit: authRateLimitOptions(),
  advanced: { ipAddress: { ipAddressHeaders: [AUTH_IP_HEADER] } },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
    expiresIn: 60 * 60, // 1 hour
    updateAge: 60 * 15, // 15 mins (every 15 mins the session expiration is updated)
  },
  database: {
    dialect: msdialect,
    type: 'mssql',
  },
  logger: {
    log: (level, message, ...args) => {
      // Send logs to our winston logger
      logger.log(level, '(Better Auth): ' + message, ...args);
    },
  },
  emailAndPassword: {
    enabled: process.env.LOCAL_AUTH == 'true',
  },
  user: {
    additionalFields: {
      // The email address we think they should be using
      // (to be checked against the one provided by an external IdP)
      registeredEmail: {
        type: 'string',
        required: false,
        input: false,
      },
      // Name they were registered with (the default better auth field is overriden on oauth login)
      registeredName: {
        type: 'string',
        required: false,
        input: false,
      },
      // First and last name, where we have them (LA users are asked on first
      // sign-in, see /your-name). registeredName is kept as "first last" so
      // existing readers keep working. Also read by the admin app.
      firstName: {
        type: 'string',
        required: false,
        input: false,
      },
      lastName: {
        type: 'string',
        required: false,
        input: false,
      },
      // Where this user was created/imported from
      source: {
        type: 'string',
        required: false,
        input: false,
      },
      locationType: {
        type: 'string',
        required: false,
        input: false,
      },
      locationId: {
        type: 'string',
        required: false,
        input: false,
      },
      smartInsights: {
        type: 'boolean',
        required: false,
        input: false,
      },
      selectedLocationId: {
        type: 'string',
        required: false,
        input: false,
      },
      selectedLocationDisplayName: {
        type: 'string',
        required: false,
        input: false,
      },
      selectedLocationCategory: {
        type: 'string',
        required: false,
        input: false,
      },
      // Unique id for analytics tracking
      // note - this is currently set during user import, not inside the app itself
      analyticsId: {
        type: 'string',
        required: false,
        input: false,
      },
      marketingConsent: {
        type: 'boolean',
        required: false,
        // This can be set by users
        input: true,
      },
      marketingConsentDate: {
        type: 'date',
        required: false,
        // This can be set by users
        input: true,
      },
      termsAccepted: {
        type: 'boolean',
        required: false,
        // This can be set by users
        input: true,
      },
      termsAcceptedDate: {
        type: 'date',
        required: false,
        // This can be set by users
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Self-service LA sign-up: validate the One Login-verified email and
        // populate LA fields (see la-signup.ts)
        before: laSignupBeforeCreateHook,
        after: async (user) => {
          await recordLaSelfServiceGrant(authDB, user).catch((error) =>
            logger.error('Could not record LA self-service access', {
              userid: user.id,
              error: error.message,
            })
          );
        },
      },
    },
  },
  plugins: [
    admin(),
    lastLoginMethod({
      storeInDatabase: true,
    }),
    comparatorGroupsPlugin(),
    getOAuthConfig(),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      await logLogoutEvent(ctx);
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (
        ctx.path.startsWith('/sign-in/') ||
        ctx.path.startsWith('/oauth2/callback/')
      ) {
        if (ctx.context.newSession) {
          logger.info('User logged in success', {
            userid: ctx.context.newSession.user.id,
            primaryLocationId: ctx.context.newSession.user.locationId,
            primaryLocationType: ctx.context.newSession.user.locationType,
            activeLocationId: ctx.context.newSession.user.selectedLocationId,
          });
          // Invited grants already count as access, so a failure here must not block sign-in
          await activateInvitedGrants(
            authDB,
            ctx.context.newSession.user
          ).catch((error) =>
            logger.error('Could not activate invited access', {
              userid: ctx.context.newSession?.user.id,
              error: error.message,
            })
          );
        }
      }
      if (ctx.path == '/error') {
        const error = ctx.query?.error;
        logger.error('Auth error', {
          error: ctx.query?.error,
          description: ctx.query?.error_description,
        });
        if (error === 'signup_disabled') {
          // This occurs for valid oauth flows which don't match existing users in the db
          throw ctx.redirect(withBasePath('/access-denied'));
        }
        if (error === 'account_not_linked') {
          // An existing user whose row is not email-verified cannot be linked to
          // an OAuth account (Better Auth requireLocalEmailVerified). Treat as no access.
          throw ctx.redirect(withBasePath('/access-denied'));
        }
        if (error === LA_DOMAIN_REJECTED_ERROR) {
          // LA self-service sign-up where the One Login account's email is not
          // on an allowed LA domain. Normally the journey's errorCallbackURL
          // handles this; this is the fallback for the default /error route.
          throw ctx.redirect(
            withBasePath(`/signup-la?error=${LA_DOMAIN_REJECTED_ERROR}`)
          );
        }
      }
    }),
  },
} satisfies BetterAuthOptions;

export const auth = betterAuth({
  ...options,
  plugins: [
    ...options.plugins,
    // Access comes from access_grant; locationType / locationId are filled from it
    customSession(async ({ user, session }) => {
      const access = await loadUserAccess(authDB, user.id);
      return {
        session,
        user: { ...user, ...locationFieldsFromAccess(access), access },
      };
    }, options),
    // https://www.better-auth.com/docs/integrations/next#server-action-cookies
    nextCookies(), // make sure this is the last plugin in the array
  ],
});

export type User = typeof auth.$Infer.Session.user;
