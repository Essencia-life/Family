<script lang="ts">
	import { page } from '$app/state';
	import { childOf, RESOURCES, toInput } from '#lib/admin.ts';
	import { deleteRow, listRows } from '#lib/remote/admin.remote.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import Children from './Children.svelte';
	import { thumbnails } from '#lib/video.ts';

	const table = $derived(page.params.table!);
	const r = $derived(RESOURCES[table]);
	const all = $derived(await listRows(table));
	const child = $derived(childOf(table));
	const open = new SvelteSet<string>();
	const cell = (column: string, value: unknown) => {
		const field = r.fields.find((f) => f.name === column);
		const text = field ? toInput(field, value) : String(value ?? '');
		// Only datetimes: replacing the first "T" everywhere ate the first letter of titles like "Tree and Sky".
		return field?.type === 'datetime' ? text.replace('T', ' ') : text;
	};

	const main = $derived(r.columns.includes('title') ? 'title' : r.columns[0]);

	async function remove(key: string) {
		if (confirm('Delete this entry? Members lose it and their progress on it.')) await deleteRow({ table, key });
	}
</script>

<div class="mb-6 flex items-center justify-between gap-4">
	<h1 class="display text-3xl">{r.label}</h1>
	<a href="/admin/{table}/new" class="btn btn-amber btn-sm">New</a>
</div>

{#snippet list(rows: typeof all)}
	<ul class="grid gap-3">
		{#each rows as { key, row } (key)}
			{@const thumb = thumbnails(row)[1]?.url}
			<li class="rounded-xl border border-white/10 p-3">
				<div class="flex gap-3 max-sm:flex-col sm:items-center">
					{#if thumb}<img src={thumb} alt="" loading="lazy" class="aspect-video rounded-lg object-cover max-sm:w-full sm:w-32 sm:shrink-0" />{/if}
					<div class="min-w-0 flex-1">
						<a href="/admin/{table}/{encodeURIComponent(key)}" class="text-fg underline">{cell(main, row[main]) || '(empty)'}</a>
						<span class="muted block">{r.columns.filter((c) => c !== main).map((c) => cell(c, row[c])).filter(Boolean).join(' · ')}</span>
					</div>
					<div class="flex gap-4">
						{#if child}
							<button class="underline" aria-expanded={open.has(key)} onclick={() => (open.has(key) ? open.delete(key) : open.add(key))}>{open.has(key) ? 'Hide' : 'Show'} {child[1].label.toLowerCase()}</button>
						{/if}
						<button class="text-hi underline" onclick={() => remove(key)}>Delete</button>
					</div>
				</div>
				{#if child && open.has(key)}<div class="mt-3"><Children table={child[0]} parent={key} /></div>{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#if r.upcoming}
	{@const col = r.upcoming.column}
	{@const ahead = all.filter(({ row }) => row[col] && Date.parse(String(row[col])) > Date.now())}
	<h2 class="display mb-3 text-xl">{r.upcoming.label}</h2>
	{#if ahead.length}{@render list(ahead.toSorted((a, b) => Date.parse(String(a.row[col])) - Date.parse(String(b.row[col]))))}{:else}<p class="muted">Nothing planned.</p>{/if}
	<h2 class="display mt-10 mb-3 text-xl">{r.upcoming.restLabel}</h2>
	{@render list(all.filter((x) => !ahead.includes(x)))}
{:else if all.length}
	{@render list(all)}
{:else}
	<p class="muted">Nothing here yet.</p>
{/if}
