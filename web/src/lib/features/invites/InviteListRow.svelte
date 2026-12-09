<!--
	One person in the Host's invite list: their photo, tag and full name, whether they're in (and since when), and
	what the Host can do: edit them, give them a new code or link, or take the invite back while it's unused.
	The two actions that can't be undone (a new code ends their sessions; taking back removes them) ask first, in place.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { shortDate } from '#lib/shared/time/partyTime.ts';
	import type { InviteForm } from './inviteForm.ts';
	import InviteFormView from './InviteForm.svelte';
	import type { InviteFormErrors } from './inviteFormErrors.ts';
	import type { InviteSummary } from './inviteSummary.ts';

	interface Props {
		person: InviteSummary;
		/** Another action is running; hold the buttons still. */
		isBusy: boolean;
		/** Saves an edit; resolves to the problems, or null when it worked. */
		onedit: (form: InviteForm) => Promise<InviteFormErrors | null>;
		/** Each resolves to a problem to show in the row, or null. */
		onresetcode: () => Promise<string | null>;
		onreissuelink: () => Promise<string | null>;
		onremove: () => Promise<string | null>;
	}

	let { person, isBusy, onedit, onresetcode, onreissuelink, onremove }: Props = $props();

	let mode: 'idle' | 'editing' | 'confirm-code' | 'confirm-remove' = $state('idle');
	let problem: string | null = $state(null);

	const isInvited = $derived(person.status === 'Invited');

	async function run(action: () => Promise<string | null>) {
		problem = await action();
		mode = 'idle';
	}

	async function saveEdit(form: InviteForm): Promise<InviteFormErrors | null> {
		const errors = await onedit(form);
		if (!errors) {
			mode = 'idle';
		}
		return errors;
	}

	function ask(next: typeof mode) {
		problem = null;
		mode = next;
	}
</script>

<li class="invite-row" class:invite-row--invited={isInvited}>
	<div class="invite-row-main">
		<PersonAvatar {person} size="48px" />
		<div class="invite-row-text">
			<span class="invite-row-tag">
				{person.tag}
				{#if person.isHost}<span class="invite-row-host">Host</span>{/if}
			</span>
			<span class="invite-row-name">{person.fullName}</span>
			<span class="invite-row-status">
				{#if isInvited}
					<span class="invite-row-light invite-row-light--off" aria-hidden="true"></span>
					Invited <span class="data">{shortDate(person.invitedAt)}</span>, not in yet
				{:else}
					<span class="invite-row-light" aria-hidden="true"></span>
					Joined
					{#if person.joinedAt !== null}<span class="data">{shortDate(person.joinedAt)}</span>{/if}
				{/if}
			</span>
		</div>
	</div>

	{#if mode === 'editing'}
		<div class="invite-row-panel">
			<InviteFormView
				submitLabel="Save changes"
				slug={person.slug}
				initialTag={person.tag}
				initialFullName={person.fullName}
				currentPhotoUrl={person.photoUrl}
				initialColor={person.color}
				onsubmit={saveEdit}
				oncancel={() => (mode = 'idle')}
			/>
		</div>
	{:else if mode === 'confirm-code'}
		<div class="invite-row-panel invite-row-confirm" role="group" aria-label="Confirm a new code">
			<p>
				Give {person.tag} a new code? Their old code stops working, and they're signed out on every
				device until they use the new one.
			</p>
			<div class="invite-row-actions">
				<Button size="small" disabled={isBusy} onclick={() => run(onresetcode)}>New code</Button>
				<Button variant="text" size="small" onclick={() => (mode = 'idle')}>Cancel</Button>
			</div>
		</div>
	{:else if mode === 'confirm-remove'}
		<div class="invite-row-panel invite-row-confirm" role="group" aria-label="Confirm taking back">
			<p>Take back {person.tag}'s invite? Their link and code stop working, and they leave the list.</p>
			<div class="invite-row-actions">
				<Button size="small" disabled={isBusy} onclick={() => run(onremove)}>Take it back</Button>
				<Button variant="text" size="small" onclick={() => (mode = 'idle')}>Cancel</Button>
			</div>
		</div>
	{:else}
		<div class="invite-row-actions invite-row-tools">
			<Button variant="text" size="small" disabled={isBusy} onclick={() => ask('editing')}>Edit</Button>
			<Button variant="text" size="small" disabled={isBusy} onclick={() => ask('confirm-code')}>
				New code
			</Button>
			<Button variant="text" size="small" disabled={isBusy} onclick={() => run(onreissuelink)}>
				New link
			</Button>
			{#if isInvited}
				<Button variant="text" size="small" disabled={isBusy} onclick={() => ask('confirm-remove')}>
					Take back
				</Button>
			{/if}
		</div>
	{/if}

	{#if problem}
		<div class="invite-row-problem"><FormProblem message={problem} /></div>
	{/if}
</li>

<style>
	.invite-row {
		display: grid;
		gap: 10px;
		padding: 16px 0;
	}

	.invite-row-main {
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
	}

	.invite-row-text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.invite-row-tag {
		display: flex;
		align-items: baseline;
		gap: 10px;
		font-size: 1.15rem;
		font-weight: 800;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	/* The Host flag is quiet: a faint word, never a badge plate. */
	.invite-row-host {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--tcz-text-faint);
	}

	.invite-row-name {
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
		overflow-wrap: anywhere;
	}

	.invite-row-status {
		display: block;
		margin-top: 2px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	/* In: a lit light. Invited: a dashed ring, not lit yet. */
	.invite-row-light {
		display: inline-block;
		width: 7px;
		height: 7px;
		margin-right: 6px;
		vertical-align: 0.05em;
		border-radius: 50%;
		background: var(--tcz-city);
	}

	.invite-row-light--off {
		border: 1px dashed var(--tcz-slate-bright);
		background: none;
	}

	.invite-row--invited .invite-row-status {
		color: var(--tcz-text-faint);
	}

	.invite-row-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 14px;
	}

	/* The tools line up under the text, not under the light. */
	.invite-row-tools,
	.invite-row-panel,
	.invite-row-problem {
		margin-left: 62px;
	}

	.invite-row-panel {
		padding: 14px 0 4px 16px;
		border-left: 1px solid var(--tcz-slate-bright);
	}

	.invite-row-confirm {
		display: grid;
		gap: 12px;
	}

	.invite-row-confirm p {
		margin: 0;
		max-width: 46ch;
		line-height: 1.5;
	}

	@media (max-width: 479px) {
		.invite-row-tools,
		.invite-row-panel,
		.invite-row-problem {
			margin-left: 0;
		}
	}
</style>
