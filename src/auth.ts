import { SvelteKitAuth } from '@auth/sveltekit';
import { SupabaseAdapter } from '@auth/supabase-adapter';
import Google from '@auth/sveltekit/providers/google';
import Resend from '@auth/sveltekit/providers/resend';
import { cancelDeletion } from '#lib/server/deletion.ts';
import {
	AUTH_EMAIL_FROM,
	AUTH_GOOGLE_ID,
	AUTH_GOOGLE_SECRET,
	RESEND_API_KEY,
	AUTH_SECRET,
	SUPABASE_SERVICE_ROLE_KEY,
	SUPABASE_URL
} from '$app/env/private';

// Users, accounts and sessions live in the `next_auth` schema in Supabase (see supabase/migrations).
const providers = [
	...(RESEND_API_KEY
		? [Resend({ name: 'Email', apiKey: RESEND_API_KEY, from: AUTH_EMAIL_FROM ?? 'Essência Family <no-reply@essencia.family>' })]
		: []),
	...(AUTH_GOOGLE_ID ? [Google({ clientId: AUTH_GOOGLE_ID, clientSecret: AUTH_GOOGLE_SECRET })] : [])
];
/** Ids of the configured providers, so the login page only shows what works. */
export const providerIds = providers.map((p) => p.id);

export const { handle, signIn, signOut } = SvelteKitAuth({
	secret: AUTH_SECRET,
	trustHost: true,
	adapter: SupabaseAdapter({ url: SUPABASE_URL, secret: SUPABASE_SERVICE_ROLE_KEY }),
	providers,
	// Our own pages in the app's look instead of the default Auth.js UI (src/routes/login).
	pages: { signIn: '/login', verifyRequest: '/login/check-email', error: '/login/error' },
	events: {
		// Logging in during the grace period takes back a deletion request.
		signIn: ({ user }) => (user.id ? cancelDeletion(user.id) : undefined)
	},
	callbacks: {
		session({ session, user }) {
			session.user.id = user.id;
			return session;
		}
	}
});
