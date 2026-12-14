<script lang="ts">
	import Avatar from './Avatar.svelte';
	let { members, max = 14 }: { members: { id: string; name: string; image?: string | null }[]; max?: number } = $props();
</script>

<div class="flex flex-wrap gap-y-1.5 pr-3">
	{#each members.slice(0, max) as m (m.id)}<span class="-mr-3"><Avatar name={m.name} image={m.image} size={38} /></span>{/each}
	{#if members.length > max}<span class="muted ml-4 self-center text-[0.8rem]">+{members.length - max}</span>{/if}
</div>
