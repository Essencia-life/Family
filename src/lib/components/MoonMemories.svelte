<script lang="ts">
	import { page } from '$app/state';
	import { ART } from '#lib/content.ts';
	import { formatDay, nextNewMoons } from '#lib/moon.ts';
	import Thumb from './Thumb.svelte';

	// shortcut: placeholder memories with artwork for photos, nothing is stored; replace with a table + storage bucket once Ben likes the look.
	type Memory = { name: string; place: string; title: string; story: string; art: string; photo?: string };
	const chosen: Memory = {
		name: 'Marta',
		place: 'Portugal',
		title: 'The morning the fog lifted',
		story:
			'I had been waking before dawn for weeks, not sure why. On the last morning of my stay I walked up the hill alone. The valley was full of fog, and then, slowly, the sun came through it and the whole land seemed to breathe out. I remembered something I had known as a child: that I am allowed to simply be here.',
		art: 'Meditation'
	};
	const memories: Memory[] = [
		{ name: 'Jonas', place: 'Germany', title: 'Hands in the soil', story: 'Planting the first fruit trees with people I had met two days before. By the evening they felt like family.', art: 'Yoga' },
		{ name: 'Aiyana', place: 'Canada', title: 'Breathing with the river', story: 'Twenty minutes of breathwork by the water, and a sadness I had carried for a year finally moved.', art: 'Breathwork' },
		{ name: 'Lucía', place: 'Spain', title: 'Fire circle', story: 'We sang until the fire was only embers. Nobody wanted to be the first to leave.', art: 'Qi Gong' },
		{ name: 'Tom', place: 'Netherlands', title: 'Dancing barefoot', story: 'I have not danced since I was a teenager. That night I forgot to be shy.', art: 'Movement' }
	];

	const lastMoon = nextNewMoons(1, Date.now() - 29.5 * 864e5)[0];
	const nextMoon = nextNewMoons(1)[0];
	const me = $derived(page.data.session?.user?.name || 'You');

	let sharing = $state(false);
	let photo = $state<string>();
	let mine = $state<Memory>();
	const hue = (name: string) => `a${[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5}`;

	function pick(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (photo) URL.revokeObjectURL(photo);
		photo = file ? URL.createObjectURL(file) : undefined;
	}

	function share(e: SubmitEvent) {
		e.preventDefault();
		const data = new FormData(e.currentTarget as HTMLFormElement);
		mine = { name: me, place: 'This moon', title: String(data.get('title')), story: String(data.get('story')), art: 'Forum', photo };
		sharing = false;
	}
</script>

<section class="mt-14">
	<p class="eyebrow mb-2">Memory of the Moon</p>
	<h2 class="display mb-2 text-2xl md:text-3xl">Moments to <span class="accent">remember.</span></h2>
	<p class="muted mb-6 max-w-2xl text-[0.9rem]">
		Share a photo and the story of a moment at Essência that stayed with you. At every new moon we choose one memory and
		place it here for the whole family.
	</p>

	<article class="chosen grid overflow-hidden md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
		<div class="relative">
			<Thumb colors={ART[chosen.art].colors} svg={ART[chosen.art].svg} portrait>
				<span class="chip on-img">Chosen at the new moon · {formatDay(lastMoon)}</span>
			</Thumb>
		</div>
		<div class="flex flex-col justify-center gap-4 p-7 md:p-10">
			<p class="display text-3xl md:text-4xl">{chosen.title}</p>
			<blockquote class="font-accent text-[1.2rem] leading-[1.6] text-stone/90 italic">“{chosen.story}”</blockquote>
			<p class="flex items-center gap-3">
				<span class="av {hue(chosen.name)}">{chosen.name[0]}</span>
				<span class="flex flex-col">
					<b class="display text-[0.95rem] text-stone">{chosen.name}</b>
					<span class="muted text-[0.72rem]">{chosen.place}</span>
				</span>
			</p>
		</div>
	</article>

	<div class="mt-10 mb-4 flex flex-wrap items-end justify-between gap-3">
		<div>
			<h3 class="display text-xl md:text-2xl">Shared this moon</h3>
			<p class="muted text-[0.8rem]">The next memory is chosen on {formatDay(nextMoon)}.</p>
		</div>
		<button class="btn btn-amber btn-sm" onclick={() => (sharing = !sharing)}>Share your memory</button>
	</div>

	{#if sharing}
		<form class="glass mb-5 grid gap-4 md:grid-cols-[220px_1fr]" onsubmit={share}>
			<label class="drop">
				{#if photo}<img src={photo} alt="Your memory" />{:else}<span>+ Add a photo</span>{/if}
				<input type="file" accept="image/*" class="sr-only" onchange={pick} />
			</label>
			<div class="flex flex-col gap-3">
				<input class="field" name="title" placeholder="Give your memory a title" required maxlength="80" />
				<textarea class="field" name="story" rows="5" placeholder="What happened, and why does it stay with you?" required maxlength="1200"></textarea>
				<p class="muted text-[0.75rem] italic">Prototype: nothing is uploaded yet, your memory only shows on this screen.</p>
				<div class="flex gap-2">
					<button class="btn btn-amber btn-sm">Share</button>
					<button type="button" class="btn btn-ghost btn-sm" onclick={() => (sharing = false)}>Cancel</button>
				</div>
			</div>
		</form>
	{/if}

	<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
		{#each mine ? [mine, ...memories] : memories as m (m.name + m.title)}
			<article class="flex flex-col">
				<Thumb colors={ART[m.art].colors} svg={ART[m.art].svg}>
					{#if m.photo}<img class="photo" src={m.photo} alt="" />{/if}
				</Thumb>
				<p class="meta">{m.name} · {m.place}</p>
				<p class="ttl">{m.title}</p>
				<p class="muted mt-1 line-clamp-3 text-[0.85rem] leading-[1.6]">{m.story}</p>
			</article>
		{/each}
	</div>
</section>

<style>
	.chosen { border-radius: 34px 10px 34px 10px; border: 1px solid rgba(232, 180, 85, 0.4); background: linear-gradient(160deg, rgba(232, 180, 85, 0.1), rgba(252, 250, 244, 0.02)); }
	.chosen :global(.thumb) { height: 100%; min-height: 280px; border-radius: 0; border: 0; }
	.drop { display: flex; aspect-ratio: 4 / 5; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; border-radius: 18px 6px 18px 6px; border: 1px dashed rgba(252, 250, 244, 0.35); color: rgba(239, 234, 219, 0.7); font-size: 0.85rem; }
	.drop:hover { border-color: rgba(232, 180, 85, 0.6); }
	.drop img, .photo { width: 100%; height: 100%; object-fit: cover; }
	.photo { position: absolute; inset: 0; z-index: 1; }
	.av { width: 38px; height: 38px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font: 700 0.85rem var(--font-display); color: #241a08; }
	.a0 { background: #e8b455; } .a1 { background: #9fb38a; } .a2 { background: #8fb6c2; } .a3 { background: #d9a68a; } .a4 { background: #c9b8e0; }
</style>
