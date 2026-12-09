<!--
	The Tab: the potluck's shared bill, worked out in the open. Your number first (who pays whom, and how it adds
	up), then tanking, the totals, what's on the tab and who fronted it, and everyone's line. The Host locks it while
	collecting and marks who's paid. Live as seats, tanks and agreements change. Money is set in Mono with the ₱.
-->
<script lang="ts">
	import { toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { tabService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import Money from '#lib/components/Money.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { TAB_LOCKED_MESSAGE, type Tab } from '#lib/features/tab/tab.ts';
	import TabMemberRow from '#lib/features/tab/TabMemberRow.svelte';
	import TankControl from '#lib/features/tab/TankControl.svelte';
	import YourNumber from '#lib/features/tab/YourNumber.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let tab = $state<Tab | null>(null);
	let isBusy = $state(false);
	let loadProblem: string | null = $state(null);

	const viewer = $derived(viewerSession.viewer);
	const isHost = $derived(viewerSession.isHost);
	const me = $derived(tab?.members.find((member) => member.participant.slug === viewer?.slug) ?? null);
	const settled = $derived(tab ? tab.members.filter((member) => member.status === 'Paid').length : 0);
	const agreed = $derived(
		tab ? tab.members.filter((member) => member.status !== 'Pending' && !member.agreementStale).length : 0
	);

	async function load() {
		try {
			tab = await tabService.getTab();
			loadProblem = null;
		} catch (error) {
			loadProblem = problemMessageOf(error);
		}
	}

	$effect(() => {
		load();
		return tabService.onChanged(load);
	});

	async function agree() {
		if (!viewer || !me) {
			return;
		}
		isBusy = true;
		try {
			tab = await tabService.updateMine({ agreed: true, tankAmount: me.tankAmount }, viewer.slug);
			toasts.show("Agreed. The Host knows you're good with your number.", 'success');
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		} finally {
			isBusy = false;
		}
	}

	/** Saves a tank (or null for an even split). Keeps an agreement only if the number doesn't move. */
	async function saveTank(tankAmount: number | null): Promise<string | null> {
		if (!viewer || !me) {
			return null;
		}
		try {
			tab = await tabService.updateMine({ agreed: false, tankAmount }, viewer.slug);
			toasts.show(tankAmount === null ? "You're back to an even split." : 'Tank saved. Everyone else just paid less.', 'success');
			return null;
		} catch (error) {
			return problemMessageOf(error);
		}
	}

	async function setPaid(slug: string, paid: boolean) {
		try {
			tab = await tabService.setPaid(slug, paid);
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}

	async function setLocked(locked: boolean) {
		try {
			tab = await tabService.setLocked(locked);
			toasts.show(locked ? 'The tab is locked. Numbers stay put while you collect.' : 'The tab is open again.');
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}
</script>

<svelte:head>
	<title>The Tab · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader title="The Tab" signpost="The potluck's shared bill">
		Everything on the table that isn't waived, split evenly between everyone who's in. What you already spent
		comes off your share, so you end up with one number.
	</PageHeader>

	{#if loadProblem && !tab}
		<p class="empty-line">{loadProblem}</p>
	{:else if tab}
		{#if tab.locked}
			<p class="locked-line" role="status">
				<Icon name="lock" size={18} />
				<span>{TAB_LOCKED_MESSAGE} Agreeing still works.</span>
			</p>
		{/if}

		<div class="tab-top">
			<div class="tab-mine">
				{#if me}
					<YourNumber member={me} {isHost} onAgree={agree} {isBusy} />
					<TankControl {tab} {me} onSave={saveTank} />
				{:else}
					<p class="empty-line">You're not on the tab. It's for everyone who has joined.</p>
				{/if}
			</div>

			<dl class="credits tab-totals">
				<div>
					<dt>On the tab</dt>
					<dd><Money amount={tab.total} size="large" /></dd>
				</div>
				<div>
					<dt>Fair share</dt>
					<dd><Money amount={tab.fairShare} size="large" /></dd>
				</div>
				<div>
					<dt>Split between</dt>
					<dd><span class="data">{tab.members.length}</span> people</dd>
				</div>
			</dl>
		</div>

		<section class="chapter chapter--split" aria-labelledby="pot-title">
			<h2 id="pot-title" class="chapter-title">What's on it</h2>
			<div>
				{#if tab.potLines.length === 0}
					<p class="empty-line">Nothing yet. Claimed seats that aren't waived show up here.</p>
				{:else}
					<ul class="hairline-list">
						{#each tab.potLines as line (line.seatId)}
							{@const fronter = data.people.get(line.claimedBy) ?? null}
							<li class="pot-line">
								<span class="pot-text">
									<span class="pot-label">{line.label}</span>
									<span class="pot-meta">
										{line.category}{#if fronter}{' '}
											· fronted by <PersonAvatar person={fronter} size="18px" />
											<span class:is-yours={fronter.slug === viewer?.slug}>{fronter.slug === viewer?.slug ? 'you' : fronter.tag}</span>{/if}
									</span>
								</span>
								<Money amount={line.price} />
							</li>
						{/each}
					</ul>
				{/if}
				<p class="pot-foot"><a href="/potluck" class="link-row">The potluck table <Icon name="arrow-right" /></a></p>
			</div>
		</section>

		<section class="chapter" aria-labelledby="everyone-title">
			<div class="everyone-head">
				<h2 id="everyone-title" class="chapter-title">Everyone</h2>
				<p class="everyone-count">
					<span class="data">{agreed}</span> agreed, <span class="data">{settled}</span> settled, of
					<span class="data">{tab.members.length}</span>
				</p>
			</div>

			{#if isHost}
				<div class="host-bar">
					<p class="host-note">
						{tab.locked
							? 'Locked: nobody can change prices, claims or tanks. Unlock when you are done collecting.'
							: 'Lock the tab before you collect, so the numbers stay put.'}
					</p>
					<Button variant="outlined" startIcon={tab.locked ? 'lock-open' : 'lock'} onclick={() => setLocked(!tab?.locked)}>
						{tab.locked ? 'Unlock the tab' : 'Lock the tab'}
					</Button>
				</div>
			{/if}

			<ul class="hairline-list everyone">
				{#each tab.members as member (member.participant.slug)}
					<TabMemberRow
						{member}
						isYou={member.participant.slug === viewer?.slug}
						canMarkPaid={isHost}
						onSetPaid={(paid) => setPaid(member.participant.slug, paid)}
					/>
				{/each}
			</ul>
			<p class="everyone-foot">
				The numbers add up to zero: what goes into the Host's pot is exactly what's paid back out.
			</p>
		</section>
	{/if}
</div>

<style>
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

	/* Your number leads; the totals sit beside it on desktop, under it on phones. */
	.tab-top {
		display: grid;
		gap: 48px;
	}

	@media (min-width: 900px) {
		.tab-top {
			grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
			gap: 64px;
			align-items: start;
		}
	}

	.tab-mine {
		display: grid;
		gap: 48px;
	}

	.tab-totals {
		--credit-columns: 1;
		grid-template-columns: minmax(0, 1fr);
	}

	.pot-line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 0;
	}

	.pot-line:first-child {
		padding-top: 0;
	}

	.pot-text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.pot-label {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.pot-meta {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 6px;
		font-size: 0.9rem;
		color: var(--tcz-text-faint);
	}

	.pot-foot {
		margin: 20px 0 0;
	}

	.everyone-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 24px;
	}

	.everyone-count {
		margin: 0;
		color: var(--tcz-text-soft);
	}

	.host-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 24px;
		margin-bottom: 8px;
		padding: 14px 0;
		border-block: 1px dashed var(--tcz-slate-bright);
	}

	.host-note {
		margin: 0;
		max-width: 52ch;
		color: var(--tcz-text-soft);
	}

	.everyone-foot {
		margin: 20px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--tcz-edge);
		font-size: 0.9rem;
		color: var(--tcz-text-faint);
	}
</style>
