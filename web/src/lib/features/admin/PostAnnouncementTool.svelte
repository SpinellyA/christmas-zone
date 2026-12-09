<!-- Host tool: post news. It lands on the Announcements page, as a toast everywhere, and on the TV. -->
<script lang="ts">
	import { liveClock, toasts } from '#lib/app/appState.svelte.ts';
	import { announcementService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import SelectField from '#lib/components/SelectField.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import type { AnnouncementTag } from '#lib/features/announcements/announcement.ts';
	import {
		announcementFrom,
		announcementTags,
		canPost
	} from '#lib/features/announcements/announcementDraft.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import AdminTool from './AdminTool.svelte';

	interface Props {
		authorSlug: string;
	}

	let { authorSlug }: Props = $props();

	let tag: AnnouncementTag = $state('Info');
	let title = $state('');
	let body = $state('');
	let isPinned = $state(false);

	const tagOptions = announcementTags.map((value) => ({ value, label: value }));
	const draft = $derived({ tag, title, body, isPinned });

	async function post(event: SubmitEvent) {
		event.preventDefault();
		const announcement = announcementFrom(draft, authorSlug, liveClock.now);
		if (!announcement) {
			toasts.show('Add a title and a message first.', 'warning');
			return;
		}
		try {
			await announcementService.post(announcement);
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			return; // keep what was typed, so it can be fixed and sent again
		}
		title = '';
		body = '';
		isPinned = false;
	}
</script>

<AdminTool
	title="Post an announcement"
	help="It lands on the Announcements page and the TV. Breaking takes over the TV for a moment."
>
	<form onsubmit={post}>
		<SelectField
			label="Tag"
			options={tagOptions}
			bind:value={() => tag, (next) => (tag = next || 'Info')}
		/>
		<TextField label="Title" bind:value={title} required maxlength={80} />
		<TextField label="Message" bind:value={body} required multiline maxlength={280} />
		<label class="pin-toggle">
			<input type="checkbox" bind:checked={isPinned} />
			<span>Pin to the top of the feed</span>
		</label>
		<div><Button type="submit" disabled={!canPost(draft)}>Post announcement</Button></div>
	</form>
</AdminTool>

<style>
	.pin-toggle {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		width: fit-content;
		font-weight: 600;
		color: var(--tcz-text-soft);
		cursor: pointer;
	}

	/* A native checkbox, drawn as a hairline square with a light that switches on when it's ticked. */
	.pin-toggle input {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-small);
		background: var(--tcz-sky);
		appearance: none;
		cursor: pointer;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.pin-toggle input::after {
		content: '';
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: transparent;
		transition: background-color 0.2s var(--tcz-ease);
	}

	.pin-toggle:hover input {
		border-color: var(--tcz-text-soft);
	}

	.pin-toggle input:checked {
		border-color: var(--tcz-city);
	}

	.pin-toggle input:checked::after {
		background: var(--tcz-city);
	}

	.pin-toggle:has(input:checked) {
		color: var(--tcz-text);
	}
</style>
