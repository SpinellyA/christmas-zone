<!--
	/join: signing back in. Friends who have joined through their invite link come back here with their gamer tag and
	the same 6-digit code. You also land here when a session ends. Wrong codes and lockouts are explained under the
	form. On the mock data (only) there's also the demo picker and a demo invite link to try.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { liveClock, liveParty, viewerSession } from '#lib/app/appState.svelte.ts';
	import { areDemoToolsEnabled } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import CodeBoxes from '#lib/features/join/CodeBoxes.svelte';
	import { isCodeComplete } from '#lib/features/join/codeDigits.ts';
	import DemoViewerPicker from '#lib/features/join/DemoViewerPicker.svelte';
	import JoinFrame from '#lib/features/join/JoinFrame.svelte';
	import { signInProblem } from '#lib/features/join/signInProblem.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let tag = $state('');
	let code = $state('');
	let problem: string | null = $state(null);
	let isChecking = $state(false);
	const problemId = $props.id();

	const viewer = $derived(viewerSession.viewer);
	const lit = $derived(cityLitFraction(liveClock.now, liveParty.or(data.party)));
	const canSubmit = $derived(tag.trim().length > 0 && isCodeComplete(code) && !isChecking);

	// Typing again clears the last problem, so it never describes an old attempt.
	$effect(() => {
		void tag;
		void code;
		problem = null;
	});

	async function signIn(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) {
			return;
		}
		isChecking = true;
		try {
			const result = await viewerSession.signIn(tag, code);
			const message = signInProblem(result, 'tag');
			if (message === null) {
				await goto('/');
				return;
			}
			problem = message;
		} catch {
			problem = "Couldn't reach the party server. Check your connection and try again.";
		} finally {
			isChecking = false;
		}
	}
</script>

<PageMeta
	title="Sign in · TheChristmasZone"
	description="Coming back? Sign in with your gamer tag and the 6-digit code from your invite."
/>

<JoinFrame {lit}>
	{#if viewer}
		<div class="join-card">
			<h1 class="join-title" tabindex="-1">You're in as {viewer.tag}.</h1>
			<p class="muted">
				{#if areDemoToolsEnabled}
					Head back in, or pick someone else below to see the site through their eyes.
				{:else}
					Head back in, or sign out to hand this device to someone else.
				{/if}
			</p>
			<div class="join-actions">
				<Button href="/">Back to Home</Button>
				<Button variant="text" onclick={() => viewerSession.signOut()}>Sign out</Button>
			</div>
		</div>
	{:else}
		<form class="join-card" onsubmit={signIn} novalidate>
			<h1 class="join-title" tabindex="-1">Welcome back.</h1>
			<p class="muted">Sign in with your gamer tag and the 6-digit code from your invite.</p>
			<div class="join-fields">
				<TextField
					label="Gamer tag"
					bind:value={tag}
					required
					autocomplete="username"
					autocapitalize="off"
					maxlength={64}
					disabled={isChecking}
				/>
				<CodeBoxes
					bind:value={code}
					label="Invite code"
					invalid={problem !== null}
					describedBy={problem ? problemId : undefined}
					disabled={isChecking}
				/>
			</div>
			{#if problem}
				<FormProblem id={problemId} message={problem} />
			{/if}
			<Button type="submit" size="large" endIcon="arrow-right" disabled={!canSubmit}>
				{isChecking ? 'Checking…' : 'Sign in'}
			</Button>
			<p class="faint join-small">
				First time here? Open the invite link the Host sent you. Lost your code? Ask the Host for a
				new one.
			</p>
		</form>
	{/if}

	<a href="/" class="link-row"><Icon name="arrow-left" /> Back to the party page</a>

	{#if areDemoToolsEnabled}
		<DemoViewerPicker people={data.people} />

		<p class="faint join-small">
			Demo: any tag on the guest list (MikaElf, say) and any six digits sign you in. Or open
			<a href="/invite/demo-kai" data-sveltekit-preload-data="false">Kai's invite</a> to try joining.
		</p>
	{/if}
</JoinFrame>

<style>
	.join-fields {
		display: grid;
		gap: 22px;
		width: 100%;
	}

	.join-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}
</style>
