<script lang="ts">
	// A round photo, or the initial on a soft colour. The name shows in a tooltip on hover and focus.
	let { name, image, size = 40 }: { name: string; image?: string | null; size?: number } = $props();
	const hue = $derived(`a${[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5}`);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<span class="av {hue}" style:width="{size}px" style:height="{size}px" style:font-size="{size * 0.4}px" data-tip={name} aria-label={name} role="img" tabindex="0">
	{#if image}<img src={image} alt="" referrerpolicy="no-referrer" />{:else}{name[0]}{/if}
</span>

<style>
	.av { position: relative; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; font-family: var(--font-display); font-weight: 700; color: #241a08; border: 2px solid var(--color-night); text-transform: uppercase; }
	.av img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
	.av::after { content: attr(data-tip); position: absolute; top: calc(100% + 6px); left: 50%; transform: translateX(-50%); z-index: 5; opacity: 0; pointer-events: none; white-space: nowrap; text-transform: none; font: 400 0.78rem var(--font-body); padding: 0.25rem 0.65rem; border-radius: 10px 3px 10px 3px; background: rgba(8, 12, 9, 0.92); border: 1px solid rgba(252, 250, 244, 0.2); color: var(--color-stone); transition: opacity 0.15s; }
	.av:hover, .av:focus-visible { z-index: 6; }
	.av:hover::after, .av:focus-visible::after { opacity: 1; }
	.a0 { background: #e8b455; } .a1 { background: #9fb38a; } .a2 { background: #8fb6c2; } .a3 { background: #d9a68a; } .a4 { background: #c9b8e0; }
</style>
