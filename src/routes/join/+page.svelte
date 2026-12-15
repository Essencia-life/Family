<script lang="ts">
	import { loadStripe } from '@stripe/stripe-js';
	import { PRICES } from '#lib/pricing.ts';
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form?: ActionData } = $props();
	let chosen = $state<'monthly' | 'yearly'>('yearly');
	$effect(() => {
		chosen = (form?.plan ?? data.plan) as 'monthly' | 'yearly';
	});
	let checkout = $state<HTMLElement>();
	// Stripe's form lives in an iframe, so it gets our colours and font as values read from the page's CSS variables.
	const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const appearance = () => ({
		theme: 'stripe' as const,
		labels: 'auto' as const,
		inputs: 'spaced' as const,
		variables: {
			colorBackground: css('--bg'),
			colorText: css('--fg'),
			colorPrimary: css('--hi'),
			colorDanger: css('--issue'),
			colorSuccess: css('--color-moss'),
			fontFamily: css('--font-body'),
			borderRadius: '12px'
		}
	});
	$effect(() => {
		if (!form?.clientSecret || !checkout) return;
		const secret = form.clientSecret;
		const dark = matchMedia('(prefers-color-scheme: dark)');
		let sdk: ReturnType<NonNullable<Awaited<ReturnType<typeof loadStripe>>>['initCheckoutFormSdk']> | undefined;
		const restyle = () => sdk?.changeAppearance(appearance());
		(async () => {
			const stripe = await loadStripe(form.publishableKey);
			if (!stripe || !checkout) return;
			sdk = stripe.initCheckoutFormSdk({ clientSecret: secret, appearance: appearance() });
			sdk.loadFonts([{ cssSrc: document.querySelector<HTMLLinkElement>('link[href*="fonts.googleapis.com/css2"]')!.href }]);
			sdk.createForm({ layout: 'expanded' }).mount(checkout);
			const loaded = await sdk.loadActions();
			if (loaded.type === 'success') {
				sdk.getForm()?.on('confirm', (event) => loaded.actions.confirm({ formConfirmEvent: event }));
			}
		})();
		dark.addEventListener('change', restyle);
		return () => dark.removeEventListener('change', restyle);
	});
	const price = $derived(
		data.earlyBird[chosen] ? PRICES.earlyBird[chosen] : PRICES[chosen]
	);
</script>

<div class="py-10">
	<div class="wrap max-w-xl!">
		<p class="eyebrow mb-2">Join</p>
		<h1 class="display mb-6 text-4xl">Become a <span class="accent">remember member.</span></h1>

		{#if form?.clientSecret}
			<div bind:this={checkout}></div>
			<a class="muted mt-4 inline-block text-[0.85rem]" href="/join?plan={form.plan}">Back</a>
		{:else}
		<form method="POST" class="glass glow flex flex-col gap-5">
			<div class="grid grid-cols-2 gap-3">
				{#each ['monthly', 'yearly'] as const as p (p)}
					<label class="glass cursor-pointer text-center has-checked:ring-2 has-checked:ring-amber">
						<input class="sr-only" type="radio" name="plan" value={p} bind:group={chosen} />
						<span class="display block text-xl">{p === 'monthly' ? 'Monthly' : 'Yearly'}</span>
						<span class="text-[0.9rem]">
							€{data.earlyBird[p] ? PRICES.earlyBird[p] : PRICES[p]}
							{#if data.earlyBird[p]}<s class="muted">€{PRICES[p]}</s>{/if}
							/ {p === 'monthly' ? 'month' : 'year'}
						</span>
					</label>
				{/each}
			</div>

			<label class="flex flex-col gap-1 text-[0.85rem]">
				Do you have a code?
				<input class="field uppercase" name="code" value={form?.code ?? ''} autocomplete="off" placeholder="Your personal code" />
				{#if form?.error}<span class="issue">{form.error}</span>{/if}
			</label>

			<button class="btn btn-amber justify-center">Continue to checkout · €{price}</button>
			<p class="muted text-[0.8rem]">With a free code you don't need a card. You can cancel any time in your account.</p>
		</form>
		{/if}
	</div>
</div>
