<script lang="ts">
	import { onMount } from 'svelte';

	let dark = $state(false);
	// app.html sets data-theme before the first paint; here we only mirror it.
	onMount(() => (dark = document.documentElement.dataset.theme === 'dark'));
	const toggle = () => {
		dark = !dark;
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		try {
			localStorage.setItem('theme', dark ? 'dark' : 'light');
		} catch {
			// storage blocked: the choice just lasts until the next visit
		}
	};
</script>

<button class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink/70 hover:text-fg" onclick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
	<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
		{#if dark}
			<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
		{:else}
			<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />
		{/if}
	</svg>
</button>
