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
	$effect(() => {
		if (!form?.clientSecret || !checkout) return;
		const secret = form.clientSecret;
		const mounted = loadStripe(form.publishableKey).then(async (stripe) => {
			const embedded = await stripe!.createEmbeddedCheckoutPage({ clientSecret: secret });
			embedded.mount(checkout!);
			return embedded;
		});
		return () => void mounted.then((embedded) => embedded.destroy());
	});
	const price = $derived(
		data.earlyBird ? PRICES.earlyBird[chosen] : PRICES[chosen]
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
							€{data.earlyBird ? PRICES.earlyBird[p] : PRICES[p]}
							{#if data.earlyBird}<s class="muted">€{PRICES[p]}</s>{/if}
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
