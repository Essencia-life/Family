<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Restore your account · Essência Family</title></svelte:head>

<div class="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-16">
	<div class="glass w-full max-w-md p-8! text-center">
		<p class="eyebrow mb-2">Welcome back</p>
		<h1 class="display mb-3 text-3xl">Restore your <span class="accent">account?</span></h1>
		<p class="muted mb-6 text-[0.88rem]">Your account is marked for deletion and will be removed in {data.daysLeft} {data.daysLeft === 1 ? 'day' : 'days'}. Do you want to keep it?</p>
		<form method="POST" action="?/restore" class="mb-3"><button class="btn btn-amber w-full justify-center">Yes, restore my account</button></form>
		<form method="POST" action="?/logout"><input type="hidden" name="redirectTo" value="/" /><button class="btn btn-ghost w-full justify-center">No, log me out</button></form>
	</div>
</div>
