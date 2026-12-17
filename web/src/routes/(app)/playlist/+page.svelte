<!-- Song requests: the queue (most hearts first), and a form to ask for a song. Titles only, no lyrics. -->
<script lang="ts">
	import { toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { songRequestService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import LightSwitch from '#lib/components/LightSwitch.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { canMarkPlayed, canRequest } from '#lib/features/playlist/playlistPermissions.ts';
	import type { SongRequest } from '#lib/features/playlist/songRequest.ts';
	import SongRow from '#lib/features/playlist/SongRow.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let queue: readonly SongRequest[] = $state([]);
	let title = $state('');
	let artist = $state('');
	let isAnonymous = $state(false);

	const viewer = $derived(viewerSession.viewer);
	const viewerSlug = $derived(viewer?.slug ?? null);

	async function load() {
		queue = viewerSlug ? await songRequestService.getQueue(viewerSlug) : [];
	}

	// Read the queue now, and again whenever it changes (with the API: live, as other friends request and heart songs).
	$effect(() => {
		load();
		return songRequestService.onQueueChanged(load);
	});

	/** Runs a change, says what went wrong if the API refused it, and shows the queue as it is now either way. */
	async function change(action: () => Promise<void>): Promise<boolean> {
		try {
			await action();
			return true;
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			return false;
		} finally {
			await load();
		}
	}

	async function toggleVote(request: SongRequest) {
		if (viewerSlug) {
			const voter = viewerSlug;
			await change(() => songRequestService.toggleVote(request.id, voter));
		}
	}

	async function markPlayed(request: SongRequest) {
		await change(() => songRequestService.markPlayed(request.id));
	}

	async function requestSong(event: SubmitEvent) {
		event.preventDefault();
		if (!viewerSlug || !canRequest(title, artist)) {
			return;
		}
		const requester = viewerSlug;
		if (!(await change(() => songRequestService.request({ title, artist, isAnonymous }, requester)))) {
			return; // keep what was typed
		}
		toasts.show(`Requested “${title.trim()}”.`, 'success');
		title = '';
		artist = '';
		isAnonymous = false;
	}
</script>

<svelte:head>
	<title>Song requests · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Pia's on the aux" title="Song requests">
		Ask for a song and heart the ones you want. Pia decides what plays. Titles only, please.
	</PageHeader>

	<ol class="hairline-list" aria-label="Requested songs, most hearts first">
		{#each queue as request (request.id)}
			<SongRow
				{request}
				requestedBy={data.people.get(request.requestedBySlug ?? '')}
				canMarkPlayed={canMarkPlayed(viewerSession.isHost)}
				onToggleVote={() => toggleVote(request)}
				onMarkPlayed={() => markPlayed(request)}
			/>
		{/each}
	</ol>

	<section class="chapter" aria-labelledby="request-title">
		<h2 id="request-title" class="chapter-title">Ask for a song</h2>
		<form class="request-form" onsubmit={requestSong}>
			<TextField label="Song title" bind:value={title} required maxlength={80} />
			<TextField label="Artist" bind:value={artist} required maxlength={60} />
			<div class="request-anonymous">
				<LightSwitch label="Stay anonymous" hint="Nobody sees who asked, not even the Host." bind:checked={isAnonymous} />
			</div>
			<Button type="submit" disabled={!canRequest(title, artist)}>Request song</Button>
		</form>
	</section>
</div>

<style>
	.request-form {
		display: grid;
		gap: 16px;
		justify-items: start;
	}

	.request-form > :global(.field) {
		width: 100%;
	}

	@media (min-width: 720px) {
		.request-form {
			grid-template-columns: 2fr 1.4fr;
		}

		.request-anonymous {
			grid-column: 1 / -1;
		}
	}
</style>
