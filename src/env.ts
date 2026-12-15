import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	SUPABASE_URL: { description: 'Supabase project URL' },
	SUPABASE_SERVICE_ROLE_KEY: { description: 'Supabase service role key. Server only, never expose it.' },
	AUTH_SECRET: { description: 'Random string of at least 32 characters, e.g. `openssl rand -hex 32`' },
	AUTH_GOOGLE_ID: { schema: optional, description: 'Google OAuth client id. Leave empty to hide Google login.' },
	AUTH_GOOGLE_SECRET: { schema: optional, description: 'Google OAuth client secret' },
	RESEND_API_KEY: { schema: optional, description: 'Resend API key for email magic links. Leave empty to hide email login.' },
	MAINTAINER_DOMAINS: {
		schema: (value) => (value || 'essencia.life,essencia.family').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean),
		description: 'Comma-separated email domains whose accounts get the admin back-office. Default: essencia.life,essencia.family'
	},
	YOUTUBE_API_KEY: { schema: optional, description: 'YouTube Data API key. Turns on "Import from YouTube" when adding a practice (paste a link; with YOUTUBE_CHANNEL_ID also lists public videos).' },
	YOUTUBE_CHANNEL_ID: { schema: optional, description: 'YouTube channel to import videos from: its id (UC…) or handle (@name)' },
	AUTH_EMAIL_FROM: { schema: optional, description: 'Sender address for magic links, e.g. "Essência Family <family@essencia.life>"' }
});
