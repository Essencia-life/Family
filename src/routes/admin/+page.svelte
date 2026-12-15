<script lang="ts">
	import { RESOURCES } from '#lib/admin.ts';
	import { PRICES } from '#lib/pricing.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1 class="display mb-2 text-3xl">Back-office</h1>
<p class="mb-8 muted">Edit what members see. Changes are live right away.</p>
<p class="glass mb-6 text-[0.95rem]">
	Early bird: <strong>{data.earlyBirdSeats}</strong> of {PRICES.earlyBirdSeats} seats taken. To end it, remove <code>STRIPE_COUPON_EARLY_MONTHLY</code> and <code>STRIPE_COUPON_EARLY_YEARLY</code> in Vercel and redeploy.
</p>
<div class="grid gap-3 sm:grid-cols-2">
	{#each Object.entries(RESOURCES).filter(([, r]) => !r.parent) as [name, r] (name)}
		<a href="/admin/{name}" class="glass card display text-xl">{r.label}</a>
	{/each}
	<a href="/admin/members" class="glass card display text-xl">Members</a>
	<a href="/admin/exchange" class="glass card display text-xl">Exchange</a>
</div>
