<!--
	Admin → Locations (Host only): where each friend's light stands in the city. A flat top-down map of Metro Cebu
	beside (on phones, above) the list of everyone. Pick someone, then click the map to drop their exact pin and drag
	it to adjust; the faint dashed ring shows where visitors see them. Or mark them as living at the TCZ House, or
	take them off the map. Changes show at once and are put back if the server says no.
-->
<script lang="ts">
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import { adminLocationService, isUsingApi, participantService } from '#lib/app/services.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import AdminLocationMap from '#lib/features/locations/AdminLocationMap.svelte';
	import { LocationDesk } from '#lib/features/locations/locationDesk.svelte.ts';
	import LocationDetail from '#lib/features/locations/LocationDetail.svelte';
	import LocationRoster from '#lib/features/locations/LocationRoster.svelte';

	const desk = new LocationDesk(adminLocationService);
	let map: AdminLocationMap | undefined = $state();

	const viewer = $derived(viewerSession.viewer);
	const isHost = $derived(viewer !== null && viewerSession.isHost);

	$effect(() => {
		if (!isHost) {
			return;
		}
		void desk.load();
		return participantService.onChanged(() => void desk.refresh());
	});

	function select(slug: string): void {
		desk.select(slug);
		const row = desk.selected;
		if (row) {
			map?.frame(row);
		}
	}

	function pinAt(lat: number, lng: number): void {
		if (desk.selectedSlug) {
			void desk.apply(desk.selectedSlug, { kind: 'pin', lat, lng });
		}
	}

	function pinAtMiddle(): void {
		const middle = map?.centre();
		if (middle) {
			pinAt(middle.lat, middle.lng);
		}
	}

	function toggleHouse(): void {
		const row = desk.selected;
		if (row) {
			void desk.apply(row.slug, row.livesAtHouse ? { kind: 'clear' } : { kind: 'house' });
		}
	}

	function clear(): void {
		const row = desk.selected;
		if (row) {
			void desk.apply(row.slug, { kind: 'clear' });
		}
	}
</script>

<svelte:head>
	<title>Locations · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page locations-page">
	<p class="back"><a href="/admin" class="link-row">Back to Host tools</a></p>
	<PageHeader signpost="Host tools" title="Friend locations">
		Where each friend's light stands in the city. You drop the exact pin; the public site only shows it blurred,
		as "around Banilad". {isUsingApi ? '' : 'Demo data: changes reset when you refresh.'}
	</PageHeader>

	{#if !viewer || !viewerSession.isHost}
		<p class="empty-line">
			{#if isUsingApi}
				Only the Host can use this page.
			{:else}
				Only the Host can use this page. Switch to AndiNorth, the demo Host, from the Demo menu to try it.
			{/if}
		</p>
	{:else}
		<div class="locations">
			<div class="locations-map">
				<AdminLocationMap
					bind:this={map}
					rows={desk.rows}
					selectedSlug={desk.selectedSlug}
					onpick={pinAt}
					onselect={select}
				/>
			</div>
			<div class="locations-side">
				<LocationDetail
					row={desk.selected}
					message={desk.message}
					isSaving={desk.selectedSlug !== null && desk.isSaving(desk.selectedSlug)}
					onpinmiddle={pinAtMiddle}
					ontogglehouse={toggleHouse}
					onclear={clear}
				/>
				{#if desk.isLoading}
					<p class="locations-note">Reading the guest list…</p>
				{:else if desk.loadProblem}
					<p class="locations-note">{desk.loadProblem}</p>
				{:else}
					<LocationRoster
						rows={desk.visibleRows}
						selectedSlug={desk.selectedSlug}
						bind:query={desk.query}
						isSaving={(slug) => desk.isSaving(slug)}
						onselect={select}
					/>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.back {
		margin: 0 0 8px;
	}

	/* Phones: the map on top, then the picked person, then the list. */
	.locations {
		display: grid;
		gap: 24px;
	}

	.locations-map {
		height: min(52svh, 440px);
	}

	.locations-side {
		display: flex;
		flex-direction: column;
		gap: 20px;
		min-width: 0;
	}

	.locations-note {
		margin: 0;
		color: var(--tcz-text-soft);
	}

	/* Desktop: the map fills the left, the person and the list run down the right. */
	@media (min-width: 960px) {
		.locations-page {
			max-width: 1280px;
		}

		/* One screen tall: the map stays whole while the list scrolls in its own column. */
		.locations {
			grid-template-columns: minmax(0, 1fr) 380px;
			gap: 32px;
			height: calc(100svh - var(--tcz-top-bar) - 40px);
			min-height: 520px;
		}

		.locations-map {
			height: 100%;
		}

		.locations-side {
			overflow-y: auto;
			padding-right: 8px;
			scrollbar-width: thin;
			scrollbar-color: var(--tcz-slate) transparent;
		}
	}
</style>
