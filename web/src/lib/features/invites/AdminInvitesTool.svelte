<!--
	Host tool: invites. Invite someone (Tag, Full name, PFP), see their code and link once, and look after everyone on
	the list: edit them, give a new code or link, or take back an invite nobody has used. The list follows the guest
	list live, so it shows people joining while the Host watches. On the mock data it's a demo: nothing leaves this
	browser, and any six digits work for anyone.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import AdminTool from '#lib/features/admin/AdminTool.svelte';
	import type { ParticipantService } from '#lib/features/participants/participantService.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { AdminInviteService } from './adminInviteService.ts';
	import { revealNewCode, revealNewInvite, revealNewLink } from './codeReveal.ts';
	import CodeRevealPanel from './CodeRevealPanel.svelte';
	import type { InviteForm } from './inviteForm.ts';
	import InviteFormView from './InviteForm.svelte';
	import { inviteFormErrorsFrom, type InviteFormErrors } from './inviteFormErrors.ts';
	import InviteListRow from './InviteListRow.svelte';
	import type { InviteSummary } from './inviteSummary.ts';
	import { OneTimeReveal } from './oneTimeReveal.svelte.ts';

	interface Props {
		invites: AdminInviteService;
		participants: ParticipantService;
		isDemo: boolean;
	}

	let { invites, participants, isDemo }: Props = $props();

	const reveal = new OneTimeReveal();
	let everyone = $state<readonly InviteSummary[] | null>(null);
	let listProblem: string | null = $state(null);
	let busySlug: string | null = $state(null);

	const joinedCount = $derived(everyone?.filter((person) => person.status === 'Joined').length ?? 0);
	const invitedCount = $derived((everyone?.length ?? 0) - joinedCount);

	async function reload() {
		try {
			everyone = await invites.list();
			listProblem = null;
		} catch (error) {
			listProblem = problemMessageOf(error);
		}
	}

	// Read the list now, and again whenever the guest list changes (an invite, an edit, someone joining).
	$effect(() => {
		void reload();
		return participants.onChanged(() => void reload());
	});

	async function create(form: InviteForm): Promise<InviteFormErrors | null> {
		try {
			const invite = await invites.create(form);
			reveal.show(revealNewInvite(invite, location.origin));
			await reload();
			return null;
		} catch (error) {
			return inviteFormErrorsFrom(error);
		}
	}

	async function edit(person: InviteSummary, form: InviteForm): Promise<InviteFormErrors | null> {
		try {
			await invites.edit(person.slug, form);
			toasts.show(`Saved ${form.tag.trim()}.`, 'success');
			await reload();
			return null;
		} catch (error) {
			return inviteFormErrorsFrom(error);
		}
	}

	/** Runs one row action, holding that row's buttons still; resolves to a problem to show, or null. */
	async function act(person: InviteSummary, action: () => Promise<void>): Promise<string | null> {
		busySlug = person.slug;
		try {
			await action();
			await reload();
			return null;
		} catch (error) {
			return problemMessageOf(error);
		} finally {
			busySlug = null;
		}
	}

	const resetCode = (person: InviteSummary) =>
		act(person, async () => {
			reveal.show(revealNewCode(person, await invites.resetCode(person.slug), location.origin));
		});

	const reissueLink = (person: InviteSummary) =>
		act(person, async () => {
			reveal.show(revealNewLink(person, await invites.reissueLink(person.slug), location.origin));
		});

	const remove = (person: InviteSummary) =>
		act(person, async () => {
			await invites.remove(person.slug);
			reveal.forget(person.slug);
			toasts.show(`${person.tag}'s invite is taken back.`);
		});
</script>

<AdminTool
	title="Invites"
	help="Invite a friend with their tag, full name and a photo. You'll get their 6-digit code and link once, to send them straight away."
>
	{#if isDemo}
		<p class="invites-demo">
			<span class="invites-demo-light" aria-hidden="true"></span>
			Demo: invites stay in this browser until you reload, and any six digits work for anyone.
		</p>
	{/if}

	<div class="invites">
		<div class="invites-new">
			{#if reveal.current}
				<CodeRevealPanel reveal={reveal.current} ondismiss={() => reveal.dismiss()} />
			{/if}
			<h3 class="invites-heading">Invite someone</h3>
			<InviteFormView submitLabel="Invite" onsubmit={create} resetOnSuccess />
		</div>

		<div class="invites-list-wrap">
			<h3 class="invites-heading">
				On the list
				{#if everyone}
					<span class="invites-count">
						<span class="data">{joinedCount}</span> in · <span class="data">{invitedCount}</span> invited
					</span>
				{/if}
			</h3>
			{#if listProblem}
				<FormProblem message={listProblem} />
			{:else if everyone === null}
				<p class="invites-empty">Reading the list…</p>
			{:else if everyone.length === 0}
				<p class="invites-empty">Nobody yet. Invite your first friend, and they'll show up here.</p>
			{:else}
				<ul class="hairline-list invites-list">
					{#each everyone as person (person.slug)}
						<InviteListRow
							{person}
							isBusy={busySlug !== null}
							onedit={(form) => edit(person, form)}
							onresetcode={() => resetCode(person)}
							onreissuelink={() => reissueLink(person)}
							onremove={() => remove(person)}
						/>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
</AdminTool>

<style>
	.invites-demo {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		padding: 10px 0;
		border-block: 1px dashed var(--tcz-edge);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	/* The demo's tell: a dashed, unlit ring, like everything that isn't real yet. */
	.invites-demo-light {
		flex: none;
		width: 7px;
		height: 7px;
		border: 1px dashed var(--tcz-text-soft);
		border-radius: 50%;
	}

	/* Phones: the form, then the list. Wide: side by side, the list set off by a hairline. */
	.invites {
		display: grid;
		gap: 48px;
	}

	@media (min-width: 1000px) {
		.invites {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			gap: 56px;
			align-items: start;
		}

		.invites-list-wrap {
			padding-left: 40px;
			border-left: 1px solid var(--tcz-edge);
		}
	}

	.invites-new {
		display: flex;
		flex-direction: column;
		gap: 18px;
		min-width: 0;
	}

	.invites-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 14px;
		margin: 0;
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.invites-count {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.invites-list {
		margin-top: 4px;
	}

	.invites-empty {
		margin: 8px 0 0;
		color: var(--tcz-text-soft);
	}
</style>
