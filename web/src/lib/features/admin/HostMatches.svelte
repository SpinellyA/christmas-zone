<!--
	The Host's look at who buys for whom. Every match stays covered until it's clicked, one at a time, so the Host
	can check on one pair without finding out who's buying for them. Nothing is loaded until it's opened, and closing
	it covers everything again.
-->
<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { participantService, secretSantaService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import type { SantaPairing } from '#lib/features/secret-santa/santaPairing.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';

	let matches = $state.raw<readonly SantaPairing[] | null>(null);
	let names = $state.raw<ReadonlyMap<string, string>>(new Map());
	let problem: string | null = $state(null);
	const uncovered = new SvelteSet<string>();

	const nameOf = (slug: string) => names.get(slug) ?? slug;

	async function open() {
		problem = null;
		try {
			const [pairs, people] = await Promise.all([secretSantaService.getMatchesAsHost(), participantService.getAll()]);
			names = new Map(people.map((person) => [person.slug, person.tag]));
			matches = pairs;
		} catch (error) {
			problem = problemMessageOf(error);
		}
	}

	function close() {
		matches = null;
		uncovered.clear();
	}

	function toggle(giverSlug: string) {
		if (!uncovered.delete(giverSlug)) {
			uncovered.add(giverSlug);
		}
	}

	// A new draw makes these out of date: cover up and close.
	$effect(() => secretSantaService.onStateChanged(close));
</script>

<div class="matches">
	{#if matches}
		<p class="matches-hint">Click a match to see it. One of them is buying for you, so peek with care.</p>
		<ul class="hairline-list">
			{#each matches as { giverSlug, receiverSlug } (giverSlug)}
				{@const isUncovered = uncovered.has(giverSlug)}
				<li>
					<button type="button" class="match" aria-expanded={isUncovered} onclick={() => toggle(giverSlug)}>
						<span class="match-giver">{nameOf(giverSlug)}</span>
						<span class="match-verb">buys for</span>
						{#if isUncovered}
							<span class="match-receiver">{nameOf(receiverSlug)}</span>
						{:else}
							<span class="match-cover"><span class="visually-hidden">hidden, click to see</span></span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
		<div><Button variant="text" startIcon="eye-off" onclick={close}>Hide the matches</Button></div>
	{:else}
		<div><Button variant="outlined" onclick={open}>See the matches</Button></div>
	{/if}
	{#if problem}<FormProblem message={problem} />{/if}
</div>

<style>
	.matches {
		display: grid;
		gap: 12px;
	}

	.matches-hint {
		margin: 0;
		color: var(--tcz-text-soft);
	}

	.match {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		gap: 16px;
		align-items: center;
		width: 100%;
		min-height: 48px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		text-align: left;
		color: var(--tcz-text);
		cursor: pointer;
	}

	.match-giver,
	.match-receiver {
		overflow-wrap: anywhere;
		font-weight: 700;
	}

	.match-verb {
		font-size: 0.88rem;
		color: var(--tcz-text-soft);
	}

	.match-receiver {
		color: var(--tcz-sodium);
	}

	/* The same width for everyone, so it says nothing about the name under it. */
	.match-cover {
		width: min(100%, 120px);
		height: 18px;
		border-radius: var(--tcz-radius);
		background: var(--tcz-slate);
	}

	.match:hover .match-cover {
		background: var(--tcz-slate-bright);
	}
</style>
