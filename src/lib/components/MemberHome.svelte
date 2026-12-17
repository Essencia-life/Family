<script lang="ts">
	import { page } from '$app/state';
	import { greeting } from '#lib/greeting.ts';
	import { ART, formatSession, gradient } from '#lib/content.ts';
	import { formatDay } from '#lib/moon.ts';
	import CourseCard from '#lib/components/CourseCard.svelte';
	import Moon from '#lib/components/Moon.svelte';
	import PlayIcon from '#lib/components/PlayIcon.svelte';
	import PracticeCard from '#lib/components/PracticeCard.svelte';
	import { getCircles } from '#lib/remote/community.remote.ts';
	import { getCourses, getLibrary, getLiveSessions } from '#lib/remote/content.remote.ts';
	import { getRhythm } from '#lib/remote/progress.remote.ts';
	import { thumbnails } from '#lib/video.ts';
	import Cover from '#lib/components/Cover.svelte';

	const [practices, courses, circles, live, rhythm] = $derived(
		await Promise.all([getLibrary(), getCourses(), getCircles(), getLiveSessions(), getRhythm()])
	);
	const nextLive = $derived(live[0]);
	const latest = $derived(practices[0]);
	const art = $derived(ART[latest?.type] ?? ART.Yoga);
	// Courses already started come first.
	const continuing = $derived([...courses].sort((a, b) => b.doneCount - a.doneCount).slice(0, 3));
	const started = $derived(courses.filter((c) => c.doneCount).length);
	const daysTo = (day: string) => Math.max(0, Math.round((Date.parse(day + 'T19:00:00Z') - Date.now()) / 864e5));
	// The server uses the time zone the browser stored in the tz cookie; the browser uses its own clock.
	const hello = greeting(import.meta.env.SSR ? (page.data.tz ?? 'Europe/Lisbon') : undefined);
	const inDays = (n: number) => (n ? `in ${n} day${n > 1 ? 's' : ''}` : 'tonight');
</script>

<div class="py-10">
	<div class="wrap">
		<div class="mb-8 flex flex-wrap items-end justify-between gap-6">
			<div>
				<p class="eyebrow mb-2">{hello}</p>
				<h1 class="display text-4xl md:text-5xl">Last morning <span class="accent">practice.</span></h1>
			</div>
		</div>

		{#if latest}
			<a href="/practice/{latest.id}" class="feature card on-dark" style={gradient(art.colors, true)}>
				<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{@html art.svg}</svg>
				<Cover thumbs={thumbnails(latest)} />
				<span class="chip mb-3 self-start bg-black/50! text-stone! backdrop-blur-sm">New · Week {latest.week} · {latest.type}</span>
				<p class="display mb-2 text-4xl md:text-6xl">{latest.title}</p>
				<p class="mb-6 text-stone/85">with {latest.teacher} · {latest.minutes} min</p>
				<span class="flex items-center gap-4"><span class="bigplay"><PlayIcon size={26} /></span><span class="font-accent text-[1.3rem] italic">Begin practice</span></span>
			</a>
		{/if}

		<div class="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#if nextLive}
				<a href="/practice/{nextLive.id}" class="glass card flex! items-center gap-5">
					<span class="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-fg text-bg"><PlayIcon size={22} /></span>
					<span>
						<span class="meta mt-0! block">Next live practice</span>
						<span class="display block text-xl">{formatSession(nextLive.starts_at!)}</span>
						<span class="muted text-[0.84rem]">{nextLive.title} · with {nextLive.teacher}</span>
					</span>
				</a>
			{/if}
			<a href="/community" class="glass card flex! items-center gap-5">
				<Moon size={68} />
				<span>
					<span class="meta mt-0! block">New moon check-in</span>
					<span class="display block text-xl">{formatDay(circles.next)}</span>
					<span class="font-accent text-[1.1rem] text-hi italic">{inDays(daysTo(circles.next))}{circles.theme ? ` · ${circles.theme.theme}` : ''}</span>
				</span>
			</a>
		</div>

		<div class="glass mt-5 grid gap-8 md:grid-cols-[auto_1fr]">
			<div>
				<p class="meta mt-0! mb-3">Your mornings · {rhythm.month}</p>
				<div class="cal">
					{#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as w, i (i)}<span class="wd">{w}</span>{/each}
					{#each { length: rhythm.lead } as _, i (i)}<span></span>{/each}
					{#each rhythm.cells as c (c.n)}<span class="cd" class:on={c.on} class:today={c.today} class:future={c.future}>{c.n}</span>{/each}
				</div>
			</div>
			<div class="flex flex-col gap-5">
				<div>
					<p class="display text-3xl">{rhythm.thisMonth} {rhythm.thisMonth === 1 ? 'morning' : 'mornings'} <span class="accent">this month</span></p>
					<p class="muted text-[0.88rem]">{rhythm.total} {rhythm.total === 1 ? 'day' : 'days'} of practice in all. Every day counts once, however many videos you do.</p>
				</div>
				<div class="flex flex-wrap gap-2">
					{#each rhythm.milestones as m (m.n)}<span class="chip" class:opacity-40={!m.reached}>{m.reached ? '✓' : ''} {m.n} {m.n === 1 ? 'day' : 'days'}</span>{/each}
				</div>
				{#if rhythm.favourites.length}
					<div>
						<p class="meta mt-0! mb-2">Your favourites</p>
						<ul class="flex flex-col gap-1.5">
							{#each rhythm.favourites as f (f.id)}<li><a class="link" href="/practice/{f.id}">{f.title}</a> <span class="muted text-[0.84rem]">· {f.times}×</span></li>{/each}
						</ul>
					</div>
				{/if}
				<p class="muted text-[0.84rem]">{started} {started === 1 ? 'course' : 'courses'} in progress</p>
			</div>
		</div>

		{#if continuing.length}
		<div class="mt-14 mb-4 flex items-end justify-between">
			<h2 class="display text-2xl md:text-3xl">Continue learning</h2>
			<a href="/courses" class="link">All courses</a>
		</div>
		<div class="rail wide">
			{#each continuing as course (course.slug)}<CourseCard {course} />{/each}
		</div>
		{/if}

		{#if practices.length > 1}
		<div class="mt-10 mb-4 flex items-end justify-between">
			<h2 class="display text-2xl md:text-3xl">Earlier mornings</h2>
			<a href="/practice" class="link">Whole archive</a>
		</div>
		<div class="rail">
			{#each practices.slice(1, 7) as practice (practice.id)}<PracticeCard {practice} />{/each}
		</div>
		{/if}
	</div>
</div>
