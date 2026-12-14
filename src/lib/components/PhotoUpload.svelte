<script lang="ts">
	// Picks a photo, lets the member frame it in a circle (drag to move, slider to zoom), then uploads a 512 px WebP (JPEG where the browser cannot make WebP).
	let { image, name, onchange }: { image?: string | null; name: string; onchange: () => void } = $props();

	const V = 256; // preview size in px
	const OUT = 512; // uploaded size in px
	let bmp = $state.raw<ImageBitmap>();
	let zoom = $state(1);
	let ox = $state(0);
	let oy = $state(0);
	let canvas = $state<HTMLCanvasElement>();
	let busy = $state(false);
	let problem = $state('');

	const scale = $derived(bmp ? (V / Math.min(bmp.width, bmp.height)) * zoom : 1);

	// Keep the photo covering the whole circle.
	function place(x: number, y: number) {
		if (!bmp) return;
		ox = Math.min(0, Math.max(V - bmp.width * scale, x));
		oy = Math.min(0, Math.max(V - bmp.height * scale, y));
	}
	function setZoom(z: number) {
		const cx = (V / 2 - ox) / scale;
		const cy = (V / 2 - oy) / scale;
		zoom = z;
		place(V / 2 - cx * scale, V / 2 - cy * scale);
	}

	async function pick(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		problem = '';
		try {
			bmp = await createImageBitmap(file); // also applies the photo's rotation
			zoom = 1;
			ox = oy = 0;
			place((V - bmp.width * scale) / 2, (V - bmp.height * scale) / 2);
		} catch {
			problem = 'This file could not be read as a photo.';
		}
	}

	function draw(c: HTMLCanvasElement, size: number) {
		const k = size / V;
		const ctx = c.getContext('2d')!;
		ctx.clearRect(0, 0, size, size);
		ctx.drawImage(bmp!, ox * k, oy * k, bmp!.width * scale * k, bmp!.height * scale * k);
	}
	$effect(() => {
		if (bmp && canvas) draw(canvas, V);
	});

	let drag: { x: number; y: number } | undefined;
	const move = (e: PointerEvent) => drag && (place(ox + e.clientX - drag.x, oy + e.clientY - drag.y), (drag = { x: e.clientX, y: e.clientY }));

	async function send(request: () => Promise<Response>) {
		busy = true;
		problem = '';
		try {
			const res = await request();
			if (!res.ok) throw new Error();
			bmp = undefined;
			onchange();
		} catch {
			problem = 'That did not work. Please try again.';
		} finally {
			busy = false;
		}
	}
	function save() {
		const out = document.createElement('canvas');
		out.width = out.height = OUT;
		draw(out, OUT);
		const upload = (blob: Blob | null) => {
			if (!blob) return (problem = 'That did not work. Please try again.');
			const body = new FormData();
			body.set('photo', blob, 'photo');
			send(() => fetch('/account/photo', { method: 'POST', body }));
		};
		// WebP is about a third smaller. Safari cannot encode it and silently hands back a PNG, so then we ask for JPEG.
		out.toBlob((blob) => (blob?.type === 'image/webp' ? upload(blob) : out.toBlob(upload, 'image/jpeg', 0.85)), 'image/webp', 0.85);
	}
</script>

<div class="flex flex-wrap items-center gap-5">
	{#if bmp}
		<div class="flex flex-col items-center gap-3">
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<canvas
				bind:this={canvas}
				width={V}
				height={V}
				class="cursor-grab touch-none rounded-full border border-white/20 active:cursor-grabbing"
				style="width:{V}px;height:{V}px"
				onpointerdown={(e) => ((drag = { x: e.clientX, y: e.clientY }), e.currentTarget.setPointerCapture(e.pointerId))}
				onpointermove={move}
				onpointerup={() => (drag = undefined)}
			></canvas>
			<input type="range" class="w-full" min="1" max="3" step="0.01" value={zoom} aria-label="Zoom" oninput={(e) => setZoom(+e.currentTarget.value)} />
		</div>
		<div class="flex gap-2">
			<button type="button" class="btn btn-amber btn-sm" disabled={busy} onclick={save}>Use this photo</button>
			<button type="button" class="btn btn-ghost btn-sm" disabled={busy} onclick={() => (bmp = undefined)}>Cancel</button>
		</div>
	{:else}
		<span class="avatar">
			{#if image}<img src={image} alt="" referrerpolicy="no-referrer" />{:else}{name[0]}{/if}
		</span>
		<div class="flex flex-wrap gap-2">
			<label class="btn btn-ghost btn-sm cursor-pointer">
				{image ? 'Change photo' : 'Add a photo'}
				<input type="file" accept="image/*" class="sr-only" onchange={pick} />
			</label>
			{#if image}
				<button type="button" class="btn btn-ghost btn-sm" disabled={busy} onclick={() => send(() => fetch('/account/photo', { method: 'DELETE' }))}>Remove</button>
			{/if}
		</div>
	{/if}
	{#if problem}<p class="issue w-full">{problem}</p>{/if}
</div>

<style>
	.avatar { width: 72px; height: 72px; border-radius: 50%; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; background: var(--color-glow); color: #241a08; font: 700 1.6rem var(--font-display); text-transform: uppercase; }
	.avatar img { width: 100%; height: 100%; object-fit: cover; }
</style>
