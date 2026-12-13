<script lang="ts">
	import { forceCollide, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force';
	import { GROUPINGS, VISITS, countryName, firstName, type MemberProfile } from '#lib/members.ts';
	import { getMembers } from '#lib/remote/community.remote.ts';

	type Node = MemberProfile & SimulationNodeDatum;
	const R = 22;

	const members = $derived(await getMembers());
	let grouping = $state('Everyone');
	let selected = $state<MemberProfile>();
	let hovered = $state<string>();
	let width = $state(0);
	// d3 moves the nodes in place; `frame` is copied from them on every tick so Svelte redraws.
	let frame = $state.raw<{ node: Node; x: number; y: number }[]>([]);
	const tip = $derived(frame.find((f) => f.node.id === hovered));

	const label = $derived(GROUPINGS[grouping]);
	const groups = $derived.by(() => {
		const count = new Map<string, number>();
		for (const m of members) count.set(label(m), (count.get(label(m)) ?? 0) + 1);
		return [...count].sort((a, b) => b[1] - a[1]);
	});
	// Roughly the radius a packed cluster of n avatars takes up.
	const radius = (n: number) => (R + 3) * Math.sqrt(n) * 1.15 + 6;
	const cols = $derived(Math.max(1, Math.min(groups.length, Math.floor(width / (2 * radius(groups[0]?.[1] ?? 1) + 40)))));
	// Each row is as tall as its biggest cluster (groups are sorted, so that is its first) plus room for the label.
	const layout = $derived.by(() => {
		const centers = new Map<string, { x: number; y: number }>();
		let top = 0;
		for (let i = 0; i < groups.length; i += cols) {
			const r = radius(groups[i][1]);
			groups.slice(i, i + cols).forEach(([g], j) => centers.set(g, { x: (j + 0.5) * (width / cols), y: top + 50 + r }));
			top += 2 * r + 60;
		}
		return { centers, height: Math.max(360, top + 20) };
	});
	const centers = $derived(layout.centers);
	const height = $derived(layout.height);
	// Each group's name sits just above its cluster, wherever the cluster settled.
	const labels = $derived(
		groups.map(([g]) => {
			const own = frame.filter((f) => label(f.node) === g);
			const x = own.reduce((s, f) => s + f.x, 0) / (own.length || 1);
			return { g, x, y: Math.min(...own.map((f) => f.y)) - R - 14, n: own.length };
		})
	);

	const nodes: Node[] = [];
	const sim = forceSimulation(nodes)
		.force('collide', forceCollide(R + 3))
		.stop()
		.on('tick', () => (frame = nodes.map((node) => ({ node, x: node.x!, y: node.y! }))));

	$effect(() => {
		if (!width) return;
		if (!nodes.length) nodes.push(...members.map((m) => ({ ...m, x: width / 2 + Math.random() * 40, y: height / 2 + Math.random() * 40 })));
		sim.nodes(nodes)
			.force('x', forceX<Node>((d) => centers.get(label(d))!.x).strength(0.09))
			.force('y', forceY<Node>((d) => centers.get(label(d))!.y).strength(0.09));
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			sim.alpha(1).tick(300);
			frame = nodes.map((node) => ({ node, x: node.x!, y: node.y! }));
		} else sim.alpha(0.9).restart();
	});
	$effect(() => () => sim.stop());

	const hue = (name: string) => `a${[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5}`;
	const tags = (m: MemberProfile) =>
		[VISITS[m.visited] && `Essência: ${VISITS[m.visited].toLowerCase()}`, m.coming && 'Coming to the new moon', !!m.practised && `${m.practised} practice${m.practised > 1 ? 's' : ''} done`, ...m.interests].filter(Boolean);
</script>

<div class="py-10">
	<div class="wrap">
		<a href="/community" class="link">&larr; Community</a>
		<p class="eyebrow mt-6 mb-2">Members</p>
		<h1 class="display mb-3 text-4xl md:text-5xl">Meet the <span class="accent">family.</span></h1>
		<p class="muted mb-8">{members.length} remember members. Gather them by what connects you.</p>

		<div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Group members by">
			{#each Object.keys(GROUPINGS) as g (g)}
				<button class="filter-btn" aria-pressed={grouping === g} onclick={() => (grouping = g)}>{g}</button>
			{/each}
		</div>

		<div class="cloud" bind:clientWidth={width} style:height="{height}px">
			{#each labels as l (l.g)}
				{#if l.n}
					<p class="glabel" style:transform="translate({l.x}px, {l.y}px) translate(-50%, -100%)">{l.g} <span>{l.n}</span></p>
				{/if}
			{/each}
			{#each frame as { node, x, y } (node.id)}
				<button
					class="av {hue(node.name)}"
					aria-label="{node.name}, {countryName(node.country) || 'country not shared'}"
					aria-pressed={selected?.id === node.id}
					style:transform="translate({x - R}px, {y - R}px)"
					onpointerenter={() => (hovered = node.id)}
					onpointerleave={() => (hovered = undefined)}
					onfocus={() => (hovered = node.id)}
					onblur={() => (hovered = undefined)}
					onclick={() => (selected = selected?.id === node.id ? undefined : node)}
				>
					{#if node.image}<img src={node.image} alt="" referrerpolicy="no-referrer" />{:else}{node.name[0]}{/if}
				</button>
			{/each}
			{#if tip}
				<span class="tip" style:transform="translate({tip.x}px, {Math.max(tip.y - R - 6, 30)}px) translate(-50%, -100%)">{firstName(tip.node.name)}</span>
			{/if}
		</div>

		{#if selected}
			<div class="glass mt-4 flex items-center gap-4" aria-live="polite">
				<span class="av big {hue(selected.name)}">{#if selected.image}<img src={selected.image} alt="" referrerpolicy="no-referrer" />{:else}{selected.name[0]}{/if}</span>
				<div>
					<p class="ttl">{selected.name}</p>
					<p class="muted text-[0.85rem]">{countryName(selected.country) || 'Country not shared'}</p>
					<div class="mt-2 flex flex-wrap gap-1.5">
						{#each tags(selected) as t (t)}<span class="chip">{t}</span>{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.cloud { position: relative; overflow: hidden; border-radius: 34px 10px 34px 10px; border: 1px solid rgba(252, 250, 244, 0.14); background: radial-gradient(ellipse at 50% 120%, rgba(232, 180, 85, 0.14), transparent 60%), linear-gradient(160deg, #0c1822, #13241f); transition: height 0.5s; }
	.glabel { position: absolute; left: 0; top: 0; white-space: nowrap; pointer-events: none; font-family: var(--font-accent); font-style: italic; font-size: 1.05rem; color: var(--color-glow); }
	.glabel span { font-family: var(--font-display); font-style: normal; font-size: 0.7rem; color: rgba(239, 234, 219, 0.6); }
	.av { position: absolute; left: 0; top: 0; width: 44px; height: 44px; border-radius: 50%; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; font: 700 1rem var(--font-display); color: #241a08; border: 2px solid var(--color-night); cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s; }
	.av:hover, .av[aria-pressed='true'] { border-color: var(--color-glow); box-shadow: 0 0 0 4px rgba(232, 180, 85, 0.25); z-index: 1; }
	.tip { position: absolute; left: 0; top: 0; z-index: 2; pointer-events: none; white-space: nowrap; padding: 0.25rem 0.65rem; border-radius: 10px 3px 10px 3px; background: rgba(8, 12, 9, 0.92); border: 1px solid rgba(252, 250, 244, 0.2); font-size: 0.78rem; color: var(--color-stone); }
	.av.big { position: static; width: 64px; height: 64px; flex-shrink: 0; font-size: 1.4rem; cursor: default; }
	.av img { width: 100%; height: 100%; object-fit: cover; }
	.a0 { background: #e8b455; } .a1 { background: #9fb38a; } .a2 { background: #8fb6c2; } .a3 { background: #d9a68a; } .a4 { background: #c9b8e0; }
</style>
