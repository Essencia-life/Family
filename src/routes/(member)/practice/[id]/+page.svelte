<script lang="ts">
	import { page } from '$app/state';
	import { ART, formatSession } from '#lib/content.ts';
	import AvatarStack from '#lib/components/AvatarStack.svelte';
	import Player from '#lib/components/Player.svelte';
	import { getPractice } from '#lib/remote/content.remote.ts';
	import { setPractised } from '#lib/remote/progress.remote.ts';

	const { practice: p, practisedBy, older, newer } = $derived(await getPractice(page.params.id!));
	const art = $derived(ART[p.type] ?? ART.Yoga);
</script>

<div class="py-8">
	<div class="wrap">
		<a href="/practice" class="link">&larr; All practices</a>
		<div class="mt-5"><Player video={p} title={p.title} colors={art.colors} svg={art.svg} /></div>
		<div class="mt-10 grid gap-8 md:grid-cols-[1fr_300px]">
			<div>
				<span class="chip">{p.planned ? `Live · ${formatSession(p.starts_at!)} · Lisbon time` : `Week ${p.week} · ${p.type}`}</span>
				<h1 class="display mt-3 mb-1 text-3xl md:text-5xl">{p.title}</h1>
				<p class="muted mb-5 text-[0.88rem]">with {p.teacher} · {p.minutes} min</p>
				<p class="muted mb-7 leading-[1.8]">{p.description}</p>
				<button
					class="btn btn-amber"
					disabled={setPractised.pending > 0}
					onclick={() => setPractised({ id: p.id, done: !p.practisedToday })}
				>
					{p.practisedToday ? '✓ Practised today' : p.practised ? 'Practised again today' : 'I practised today'}
				</button>
				{#if p.times}<p class="muted mt-3 text-[0.82rem]">You have practised this {p.times === 1 ? 'once' : `${p.times} times`}.</p>{/if}
				{#if practisedBy.total}
					<div class="mt-6">
						<p class="muted mb-2 text-[0.82rem]">
							{p.practised ? 'You and ' : ''}{practisedBy.total} {p.practised ? 'other ' : ''}{practisedBy.total === 1 ? 'member' : 'members'} practised this
						</p>
						<AvatarStack members={practisedBy.shown} />
					</div>
				{/if}
			</div>
			<div class="glass self-start">
				<p class="display mb-3 text-xl">Before you start</p>
				<ul class="ticks flex flex-col gap-1.5">
					<li>A quiet corner and a mat or blanket</li>
					<li>Comfortable clothes</li>
					<li>An empty or light stomach</li>
					<li>{p.minutes} minutes, undisturbed</li>
				</ul>
			</div>
		</div>
		<div class="mt-12 flex justify-between border-t border-white/10 pt-5">
			{#if older}<a class="link" href="/practice/{older.id}">&larr; Week {older.week}: {older.title}</a>{:else}<span></span>{/if}
			{#if newer}<a class="link" href="/practice/{newer.id}">Week {newer.week}: {newer.title} &rarr;</a>{/if}
		</div>
	</div>
</div>
