<script lang="ts">
	import { videoIdFromLink } from '#lib/youtubeImport.ts';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { RESOURCES, toInput, type Field } from '#lib/admin.ts';
	import { getRow, getYoutubeSuggestions, getYoutubeVideo, saveRow } from '#lib/remote/admin.remote.ts';

	const table = $derived(page.params.table!);
	const key = $derived(page.params.key === 'new' ? '' : page.params.key!);
	const r = $derived(RESOURCES[table]);
	// A new entry can be prefilled from the link, e.g. ?course_slug=permaculture&position=4.
	const row = $derived(key ? await getRow({ table, key }) : Object.fromEntries(page.url.searchParams));
	const back = $derived(r.parent?.table ?? table);
	const types = { text: 'text', textarea: 'text', number: 'number', date: 'date', datetime: 'datetime-local', url: 'url', select: 'text', list: 'text' };
	// One form state per entry: a shared one kept typed values when opening another entry, and saving wrote them there.
	const save = $derived(saveRow.for(`${table}/${key || 'new' + page.url.search}`));
	const attrs = (f: Field) => save.fields[f.name].as('text', toInput(f, row[f.name]) || (f.options?.[0] ?? ''));
	const suggestions = $derived(table === 'practices' && !key ? await getYoutubeSuggestions() : null);
	const prefill = ({ video_id, title, teacher, type, minutes, description, published_on }: { video_id: string; title: string; teacher: string; type: string; minutes: number; description: string; published_on: string }) =>
		`/admin/practices/new?${new URLSearchParams({ title, teacher, type, minutes: String(minutes), description, published_on, video_provider: 'youtube', video_id })}`;
	let link = $state('');
	let linkError = $state('');
	async function importLink(e: SubmitEvent) {
		e.preventDefault();
		try {
			await goto(prefill(await getYoutubeVideo(link)));
			link = linkError = '';
		} catch (err) {
			linkError = (err as { body?: { message?: string } }).body?.message ?? 'Could not load this video';
		}
	}
</script>

<a href="/admin/{back}" class="text-[0.85rem] underline muted">← {RESOURCES[back].label}</a>
<h1 class="display mt-2 mb-6 text-3xl">{key ? 'Edit' : 'New'}</h1>

{#if suggestions?.configured}
	<details class="glass mb-6 max-w-2xl text-[0.85rem]" open={!page.url.search}>
		<summary class="cursor-pointer">Import from YouTube</summary>
		<form class="mt-3 flex gap-2" onsubmit={importLink}>
			<input class="field flex-1" bind:value={link} placeholder="Paste a YouTube link (also unlisted videos)" required />
			<button class="btn btn-amber btn-sm">Load</button>
		</form>
		{#if linkError}<p class="issue mt-2">{linkError}</p>{/if}
		<p class="muted mt-3">Public videos of the channel, not yet a practice ({suggestions.videos.length}):</p>
		<ul class="mt-3 grid gap-2">
			{#each suggestions.videos as s (s.video_id)}
				<li>
					<a class="underline" href={prefill(s)}>{s.title}</a>
					<span class="muted"> · {s.minutes} min · {s.published_on}</span>
				</li>
			{:else}
				<li class="muted">Nothing new.</li>
			{/each}
		</ul>
	</details>
{/if}

<form class="glass grid max-w-2xl gap-4 text-[0.85rem]" {...save}>
	<input {...save.fields._table.as('hidden', table)} />
	<input {...save.fields._key.as('hidden', key)} />
	{#each r.fields as f (f.name)}
		<label class="flex flex-col gap-1">
			<span>{f.label}{f.required ? ' *' : ''}</span>
			{#if f.type === 'textarea'}
				<textarea class="field min-h-32" {...attrs(f)}></textarea>
			{:else if f.type === 'select'}
				<select class="field" {...attrs(f)}>
					{#each f.options ?? [] as option (option)}<option>{option}</option>{/each}
				</select>
			{:else}
				<!-- The primary key stays fixed once created: other tables point to it. -->
				<input class="field" {...attrs(f)} type={types[f.type]} readonly={!!key && f.name === r.key} onchange={f.name === 'video_id' ? (e) => (e.currentTarget.value = videoIdFromLink(e.currentTarget.value) || e.currentTarget.value) : undefined} />
			{/if}
			{#if f.hint}<span class="opacity-60">{f.hint}</span>{/if}
			{#each save.fields[f.name].issues() ?? [] as issue (issue.message)}<span class="issue">{issue.message}</span>{/each}
		</label>
	{/each}
	{#each save.fields.issues() ?? [] as issue (issue.message)}<p class="issue">{issue.message}</p>{/each}
	<div><button class="btn btn-amber btn-sm" disabled={save.pending > 0}>Save</button></div>
</form>
