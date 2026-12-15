<script lang="ts">
	import { page } from '$app/state';

	const status = $derived(page.status);
	const copy = $derived(
		status === 404
			? ['Lost the path', "This place doesn't exist", 'The page you are looking for may have moved, or it was never here. Let us find our way back together.']
			: status === 401 || status === 403
				? ['Not this way', "This door isn't open for you", page.error?.message || 'You may need to sign in, or this space is for someone else.']
				: ['Pause', 'Something stumbled on our side', 'Please take a breath and try again in a moment. If it stays, let us know.']
	);
</script>

<svelte:head><title>{status} · Essência Family</title></svelte:head>

<section class="relative isolate overflow-hidden px-6 pt-24 pb-40 text-center" style:background="var(--hero-bg)">
	<div class="pointer-events-none absolute inset-0 -z-10" style:background="var(--hero-glow)"></div>
	<p class="eyebrow mb-3">{copy[0]}</p>
	<div class="display mb-2 text-[clamp(5rem,18vw,9rem)] leading-none opacity-30" aria-hidden="true">{status}</div>
	<h1 class="display mb-4 text-3xl md:text-4xl">{copy[1]}</h1>
	<p class="muted mx-auto mb-8 max-w-md">{copy[2]}</p>
	<div class="flex flex-wrap justify-center gap-3">
		<a href="/" class="btn btn-amber">Back home</a>
		{#if status === 401 || status === 403}<a href="/login" class="btn">Log in</a>{/if}
	</div>
	<svg class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 w-full" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
		<path d="M0 90 Q300 20 600 80 T1200 60 V160 H0Z" fill="var(--hill1)" />
		<path d="M0 120 Q350 60 700 110 T1200 100 V160 H0Z" fill="var(--hill2)" />
		<path d="M0 145 Q400 105 800 140 T1200 130 V160 H0Z" fill="var(--hill3)" />
	</svg>
</section>
