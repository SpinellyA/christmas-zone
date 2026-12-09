<!--
	The potluck table, course by course. Every seat has a price; anyone can open one, one friend claims it, and a
	claimer can waive it ("I've got this one") to keep it off The Tab. Live as other friends open and claim seats.
	While the Host has the tab locked, claims, prices and waivers rest (opening a seat still works).
-->
<script lang="ts">
	import { toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { potluckService, tabService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import OpenSeatForm from '#lib/features/potluck/OpenSeatForm.svelte';
	import { potluckCategories } from '#lib/features/potluck/potluckCategories.ts';
	import type { PotluckSeat } from '#lib/features/potluck/potluckSeat.ts';
	import type { NewSeat, SeatClaim } from '#lib/features/potluck/potluckService.ts';
	import { openSeatsLine, potluckSummaryOf } from '#lib/features/potluck/potluckSummary.ts';
	import SeatRow from '#lib/features/potluck/SeatRow.svelte';
	import { TAB_LOCKED_MESSAGE } from '#lib/features/tab/tab.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { time } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let seats: readonly PotluckSeat[] = $state([]);
	let isLoaded = $state(false);
	let locked = $state(false);
	let openingIn: string | null = $state(null);

	const viewer = $derived(
		viewerSession.viewer ? { slug: viewerSession.viewer.slug, isHost: viewerSession.isHost } : null
	);
	const summary = $derived(potluckSummaryOf(seats));

	async function loadSeats() {
		seats = await potluckService.getSeats();
		isLoaded = true;
	}

	async function loadLock() {
		try {
			locked = (await tabService.getTab()).locked;
		} catch {
			// The tab is for friends only; the table still works without knowing.
		}
	}

	// Read the table now, and again whenever a seat or the tab changes (with the API: live, as friends claim seats).
	$effect(() => {
		loadSeats();
		loadLock();
		const stopSeats = potluckService.onSeatsChanged(loadSeats);
		const stopTab = tabService.onChanged(loadLock);
		return () => {
			stopSeats();
			stopTab();
		};
	});

	/** Runs a write; a refusal is a toast with the API's words. True when it went through. */
	async function attempt(write: () => Promise<unknown>, success: string): Promise<boolean> {
		try {
			await write();
			toasts.show(success, 'success');
			return true;
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			await Promise.all([loadSeats(), loadLock()]);
			return false;
		}
	}

	function claim(seat: PotluckSeat, claim: SeatClaim) {
		return attempt(
			() => potluckService.claim(seat.id, claim, viewer!),
			claim.waive
				? `You've got ${seat.label}, and it's off the tab. Thank you!`
				: `You're bringing ${seat.label}. Thank you!`
		);
	}

	function update(seat: PotluckSeat, claim: SeatClaim) {
		return attempt(() => potluckService.updateClaim(seat.id, claim, viewer!), 'Saved your claim.');
	}

	function release(seat: PotluckSeat) {
		return attempt(() => potluckService.release(seat.id, viewer!), `${seat.label} is open again.`);
	}

	async function remove(seat: PotluckSeat) {
		await attempt(() => potluckService.remove(seat.id, viewer!), `Removed ${seat.label}.`);
	}

	async function open(seat: NewSeat): Promise<string | null> {
		try {
			await potluckService.openSeat(seat, viewer!);
			toasts.show(`${seat.label} is on the table. Claim it if you're bringing it.`, 'success');
			openingIn = null;
			return null;
		} catch (error) {
			return problemMessageOf(error);
		}
	}
</script>

<svelte:head>
	<title>Potluck · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader
		signpost={data.dinnerAt ? `Dinner at ${time(data.dinnerAt)}` : 'Dinner'}
		title="The potluck table"
	>
		Open a seat for anything the night needs, or claim one and bring it. Every seat has a price; the claimed
		ones go on The Tab and get split, unless you say you've got it.
	</PageHeader>

	{#if locked}
		<p class="locked-line" role="status">
			<Icon name="lock" size={18} />
			<span>{TAB_LOCKED_MESSAGE}</span>
		</p>
	{/if}

	{#if isLoaded}
		<div class="table-summary">
			<p class="summary-open">{openSeatsLine(summary.openSeats)}</p>
			<p class="summary-tab">
				<span class="summary-label">On The Tab so far</span>
				<Money amount={summary.onTheTab} size="large" />
				<a href="/tab" class="link-row summary-link">See the split <Icon name="arrow-right" /></a>
			</p>
		</div>
	{/if}

	{#if viewer}
		{#each potluckCategories as category (category)}
			{@const courseSeats = seats.filter((seat) => seat.category === category)}
			<section class="chapter chapter--split course" aria-labelledby="course-{category}">
				<h2 id="course-{category}" class="chapter-title">{category}</h2>
				<div>
					{#if courseSeats.length > 0}
						<ul class="hairline-list">
							{#each courseSeats as seat (seat.id)}
								<SeatRow
									{seat}
									people={data.people}
									{viewer}
									{locked}
									onClaim={(next) => claim(seat, next)}
									onUpdate={(next) => update(seat, next)}
									onRelease={() => release(seat)}
									onRemove={() => remove(seat)}
								/>
							{/each}
						</ul>
					{:else if isLoaded}
						<p class="course-empty">Nothing here yet.</p>
					{/if}
					{#if openingIn === category}
						<OpenSeatForm {category} onOpen={open} onCancel={() => (openingIn = null)} />
					{:else}
						<div class="course-open">
							<Button variant="text" size="small" startIcon="plus" onclick={() => (openingIn = category)}>
								Open a seat in {category}
							</Button>
						</div>
					{/if}
				</div>
			</section>
		{/each}
	{/if}
</div>

<style>
	/* Locked: a plain line behind a lock, not a scolding banner. */
	.locked-line {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		margin: 0 0 32px;
		max-width: 60ch;
		padding: 14px 0;
		border-block: 1px solid var(--tcz-edge);
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.locked-line :global(.icon) {
		flex: none;
		margin-top: 2px;
	}

	/* The table at a glance, under a hairline: what's open, and what's on the tab. */
	.table-summary {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px 40px;
		padding-top: 16px;
		border-top: 1px solid var(--tcz-edge);
	}

	.summary-open {
		margin: 0;
		max-width: 26ch;
		font-size: clamp(1.15rem, 3.4vw, 1.4rem);
		font-weight: 700;
		line-height: 1.35;
		text-wrap: balance;
	}

	.summary-tab {
		display: grid;
		justify-items: start;
		gap: 6px;
		margin: 0;
	}

	.summary-label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.summary-link {
		font-size: 0.92rem;
	}

	/* Courses sit closer together than a page's chapters: it's one table. */
	.course {
		margin-top: clamp(48px, 8vw, 88px);
	}

	.course-empty {
		margin: 0 0 8px;
		color: var(--tcz-text-faint);
	}

	.course-open {
		padding-top: 10px;
		border-top: 1px solid var(--tcz-edge);
	}

	.course .hairline-list + .course-open {
		margin-top: 0;
	}
</style>
