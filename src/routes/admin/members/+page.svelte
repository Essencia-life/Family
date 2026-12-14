<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import { countryName, VISITS } from '#lib/members.ts';
	import { getAllMembers } from '#lib/remote/admin.remote.ts';

	const members = $derived(await getAllMembers());
	const hidden = (m: (typeof members)[number]) => m.profile?.show_in_overview === false;
</script>

<h1 class="display mb-2 text-3xl">Members</h1>
<p class="muted mb-6 text-[0.85rem]">{members.length} accounts, no filter: team accounts and members who hide themselves are included.</p>

{#each members as m (m.id)}
	<div class="flex items-center gap-3 border-b border-white/8 py-3 text-[0.85rem]">
		<Avatar name={m.name || m.email || '?'} image={m.image} size={36} />
		<div class="min-w-0 flex-1">
			<span class="font-display">{m.name || '(no name)'}</span>
			{#if m.team}<span class="chip ml-1">Team</span>{/if}
			{#if hidden(m)}<span class="chip ml-1">Hidden in overview</span>{/if}
			<span class="muted block break-all">{m.email}</span>
			<span class="muted block">
				{[m.profile?.country && countryName(m.profile.country), m.profile?.visited && VISITS[m.profile.visited], ...(m.profile?.interests ?? [])]
					.filter(Boolean)
					.join(' · ') || 'No profile yet'}
			</span>
		</div>
	</div>
{/each}
