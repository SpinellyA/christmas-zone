<!-- News from the crew: pinned first, then newest. New posts appear straight away (stands in for live updates). -->
<script lang="ts">
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import { announcementService, announcementSimulator } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { Announcement } from '#lib/features/announcements/announcement.ts';
	import AnnouncementEntry from '#lib/features/announcements/AnnouncementEntry.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let feed: readonly Announcement[] = $state([]);

	$effect(() => {
		const refresh = async () => (feed = await announcementService.getFeed());
		refresh();
		return announcementService.onPosted(refresh);
	});
</script>

<svelte:head>
	<title>Announcements · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="News from the crew" title="Announcements">
		Pinned first, then newest. On the night, these also show up on the TV.
	</PageHeader>

	<ol class="hairline-list feed" aria-live="polite">
		{#each feed as announcement (announcement.id)}
			<li>
				<AnnouncementEntry
					{announcement}
					author={data.people.get(announcement.authorSlug) ?? null}
					now={liveClock.now}
				/>
			</li>
		{/each}
	</ol>

	<div class="demo-strip">
		<span>Demo only. Stands in for live updates.</span>
		<Button
			variant="outlined"
			size="small"
			startIcon="megaphone"
			onclick={() => announcementSimulator.simulate()}
		>
			Simulate new announcement
		</Button>
	</div>
</div>

<style>
	/* The header already gives plenty of air; the first dispatch starts right under it. */
	.feed {
		margin-top: calc(-1 * clamp(24px, 4vw, 36px));
	}
</style>
