<script lang="ts">
	import type { PageProps } from './$types';
	import { page } from '$app/state';
	import PhotoUpload from '#lib/components/PhotoUpload.svelte';
	import { COUNTRIES, INTERESTS, VISITS, countryName } from '#lib/members.ts';
	import { GRACE_DAYS } from '#lib/deletion.ts';
	import { PRICES } from '#lib/pricing.ts';
	import { getAccount, updateName, updatePrivacy, updateProfile } from '#lib/remote/account.remote.ts';

	let { form }: PageProps = $props();
	const account = $derived(await getAccount());
	const m = $derived(account.membership);
	// Fill the profile form once with what is saved.
	let seeded = false;
	$effect(() => {
		if (seeded) return;
		seeded = true;
		const p = account.profile;
		updateProfile.fields.set({ lives_in: p?.country ?? '', visited: p?.visited ?? '', interests: (p?.interests ?? []) as (typeof INTERESTS)[number][] });
		// Everything is visible until a member switches it off.
		updatePrivacy.fields.set({ show_in_overview: p?.show_in_overview ?? true, show_practices: p?.show_practices ?? true, show_moon: p?.show_moon ?? true });
	});
	const sortedCountries = [...COUNTRIES].sort((a, b) => countryName(a).localeCompare(countryName(b)));
	const renews = $derived(m?.renews_on && new Date(m.renews_on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
</script>

<div class="py-10">
	<div class="wrap max-w-2xl!">
		{#if page.url.searchParams.has('welcome')}
			<p class="glass glow mb-6 text-[0.95rem]">Welcome to the family! Add a photo and a few words about you, so the others can find you. You can change everything later.</p>
		{/if}
		<p class="eyebrow mb-2">Account</p>
		<h1 class="display mb-8 text-4xl">Your <span class="accent">membership.</span></h1>

		<div class="glass glow mb-5">
			{#if m}
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p class="display text-xl">Essência Family, {m.plan}</p>
						{#if renews}<p class="muted text-[0.85rem]">{m.ending ? 'Ends on' : 'Renews on'} {renews} · {(m.amount ?? PRICES[m.plan as 'monthly' | 'yearly']) === 0 ? 'free' : `€${m.amount ?? PRICES[m.plan as 'monthly' | 'yearly']}`}</p>{/if}
					</div>
					<span class="chip">{m.status.replace('_', ' ')}</span>
				</div>
				{#if form?.portalError}<p class="issue mt-3">{form.portalError}</p>{/if}
				<div class="mt-4 flex gap-3">
					{#if m.billing}
						<form method="POST" action="?/portal"><button class="btn btn-ghost btn-sm">Manage membership</button></form>
					{/if}
					{#if m.status === 'canceled'}<a class="btn btn-amber btn-sm" href="/join">Rejoin</a>{/if}
				</div>
			{:else}
				<p class="display text-xl">Remember member</p>
				{#if account.payments && !account.maintainer}
					<p class="muted mb-3 text-[0.85rem]">You are not a member yet.</p>
					<a class="btn btn-amber btn-sm" href="/join">Become a member</a>
				{:else}
					<p class="muted text-[0.85rem]">Your access is free for now.</p>
				{/if}
			{/if}
		</div>

		<form class="glass mb-5" {...updateName}>
			<p class="display mb-3 text-xl">Your details</p>
			<div class="grid gap-3 text-[0.85rem] md:grid-cols-2">
				<label class="flex flex-col gap-1">
					Name
					<input class="field" {...updateName.fields.name.as('text', account.name)} />
					{#each updateName.fields.name.issues() ?? [] as issue (issue.message)}<span class="issue">{issue.message}</span>{/each}
				</label>
				<label class="flex flex-col gap-1">
					Email
					<input class="field opacity-70" value={account.email} readonly title="Your email is how you log in" />
				</label>
			</div>
			<div class="mt-4 flex items-center gap-3">
				<button class="btn btn-amber btn-sm" disabled={updateName.pending > 0}>Save</button>
				{#if updateName.result?.saved}<span class="muted text-[0.8rem]">Saved</span>{/if}
			</div>
		</form>

		<div class="glass mb-5">
			<p class="display mb-3 text-xl">Your photo</p>
			<PhotoUpload image={account.image} name={account.name} onchange={() => getAccount().refresh()} />
		</div>

		<!-- Without this callback Kit resets the form after a save, which would blank what was just saved. -->
		<form
			class="glass mb-5"
			{...updateProfile.enhance(async ({ submit }) => {
				await submit();
			})}
		>
			<p class="display mb-1 text-xl">About you</p>
			<p class="muted mb-3 text-[0.85rem]">Shown to other members in the members overview, unless you hide yourself under Privacy.</p>
			<div class="flex flex-col gap-4 text-[0.85rem]">
				<label class="flex flex-col gap-1">
					Where do you live?
					<select class="field" autocomplete="off" {...updateProfile.fields.lives_in.as('select')}>
						<option value="">Prefer not to say</option>
						{#each sortedCountries as c (c)}<option value={c}>{countryName(c)}</option>{/each}
					</select>
				</label>
				<label class="flex flex-col gap-1">
					Have you visited Essência?
					<select class="field" {...updateProfile.fields.visited.as('select')}>
						<option value="">Not yet</option>
						{#each Object.entries(VISITS) as [key, label] (key)}<option value={key}>{label}</option>{/each}
					</select>
				</label>
				<fieldset>
					<legend class="mb-2">What are you interested in?</legend>
					<div class="flex flex-wrap gap-x-5 gap-y-2">
						{#each INTERESTS as i (i)}
							<label class="flex items-center gap-2"><input {...updateProfile.fields.interests.as('checkbox', i)} /> {i}</label>
						{/each}
					</div>
				</fieldset>
			</div>
			<div class="mt-4 flex items-center gap-3">
				<button class="btn btn-amber btn-sm" disabled={updateProfile.pending > 0}>Save</button>
				{#if updateProfile.result?.saved}<span class="muted text-[0.8rem]">Saved</span>{/if}
			</div>
		</form>

		<form
			class="glass mb-5"
			{...updatePrivacy.enhance(async ({ submit }) => {
				await submit();
			})}
		>
			<p class="display mb-1 text-xl">Privacy</p>
			<p class="muted mb-3 text-[0.85rem]">Choose what other members can see about you.</p>
			<div class="flex flex-col gap-2 text-[0.85rem]">
				<label class="flex items-center gap-2"><input {...updatePrivacy.fields.show_in_overview.as('checkbox')} /> Show me in the members overview</label>
				<label class="flex items-center gap-2"><input {...updatePrivacy.fields.show_practices.as('checkbox')} /> Show my face on practice pages</label>
				<label class="flex items-center gap-2"><input {...updatePrivacy.fields.show_moon.as('checkbox')} /> Show when I announce I am coming to a new moon circle (my face on the moon card, a tag in the overview)</label>
			</div>
			<div class="mt-4 flex items-center gap-3">
				<button class="btn btn-amber btn-sm" disabled={updatePrivacy.pending > 0}>Save</button>
				{#if updatePrivacy.result?.saved}<span class="muted text-[0.8rem]">Saved</span>{/if}
			</div>
		</form>

		<div class="glass mb-5">
			<p class="display mb-1 text-xl">Your data</p>
			<p class="muted mb-3 text-[0.85rem]">Download everything we store about you as a JSON file.</p>
			<a class="btn btn-ghost btn-sm" href="/account/export" download>Download my data</a>
		</div>

		<div class="flex flex-wrap items-start gap-3">
			<form method="POST" action="?/logout">
				<input type="hidden" name="redirectTo" value="/" />
				<button class="btn btn-ghost btn-sm">Log out</button>
			</form>
			<details class="text-[0.85rem]" open={!!form?.deleteError}>
				<summary class="btn btn-ghost btn-sm cursor-pointer">Delete account</summary>
				<form method="POST" action="?/delete" class="glass mt-3 max-w-md">
					<p class="mb-3">
						Your account is marked for deletion and you are logged out. After {GRACE_DAYS} days we delete your profile, photo, posts, progress and membership for good.
						Log in again before then and you can restore it. Payment records stay with our payment provider, as tax law requires.
					</p>
					{#if form?.deleteError}<p class="issue mb-3">{form.deleteError}</p>{/if}
					<button class="btn btn-amber btn-sm">Yes, delete my account</button>
				</form>
			</details>
		</div>
	</div>
</div>
