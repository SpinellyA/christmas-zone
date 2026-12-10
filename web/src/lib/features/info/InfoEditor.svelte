<!-- The Host writes the Info page: topics (a title, an optional headline, one point per line) and questions. -->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import { infoService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { FaqItem } from './faqItem.ts';
	import { draftOfInfo, infoFrom, infoProblem } from './infoDraft.ts';
	import type { InfoSection } from './infoSection.ts';

	interface Props {
		sections: readonly InfoSection[];
		faq: readonly FaqItem[];
	}

	let { sections, faq }: Props = $props();

	// svelte-ignore state_referenced_locally
	let draft = $state(draftOfInfo(sections, faq));
	let problem: string | null = $state(null);
	let isSaving = $state(false);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		problem = infoProblem(draft);
		if (problem) {
			return;
		}
		isSaving = true;
		try {
			const info = infoFrom(draft);
			await infoService.save(info.sections, info.faq);
			draft = draftOfInfo(info.sections, info.faq);
			toasts.show('Info page saved.', 'success');
		} catch (error) {
			problem = problemMessageOf(error);
		} finally {
			isSaving = false;
		}
	}
</script>

<form class="info-editor" onsubmit={save} novalidate>
	<section class="editor-part" aria-labelledby="edit-topics">
		<h2 id="edit-topics" class="editor-title">Topics</h2>
		<p class="editor-help">
			A topic called <strong>Dress code</strong> also puts its headline on the landing page.
		</p>
		{#each draft.sections as section, index (section)}
			<div class="editor-item" role="group" aria-label="Topic {index + 1}">
				<div class="editor-fields">
					<TextField label="Title" required maxlength={80} bind:value={section.title} />
					<TextField label="Headline" maxlength={120} bind:value={section.headline} />
					<TextField label="Points" multiline hint="One per line." bind:value={section.points} />
				</div>
				<IconButton
					icon="trash"
					label="Remove topic {index + 1}"
					onclick={() => draft.sections.splice(index, 1)}
				/>
			</div>
		{/each}
		<div>
			<Button
				variant="outlined"
				startIcon="plus"
				onclick={() => draft.sections.push({ title: '', headline: '', points: '' })}
			>
				Add a topic
			</Button>
		</div>
	</section>

	<section class="editor-part" aria-labelledby="edit-questions">
		<h2 id="edit-questions" class="editor-title">Questions</h2>
		{#each draft.faq as item, index (item)}
			<div class="editor-item" role="group" aria-label="Question {index + 1}">
				<div class="editor-fields">
					<TextField label="Question" required maxlength={200} bind:value={item.question} />
					<TextField label="Answer" required multiline maxlength={1000} bind:value={item.answer} />
				</div>
				<IconButton
					icon="trash"
					label="Remove question {index + 1}"
					onclick={() => draft.faq.splice(index, 1)}
				/>
			</div>
		{/each}
		<div>
			<Button
				variant="outlined"
				startIcon="plus"
				onclick={() => draft.faq.push({ question: '', answer: '' })}
			>
				Add a question
			</Button>
		</div>
	</section>

	{#if problem}<FormProblem message={problem} />{/if}
	<div>
		<Button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save the info page'}</Button>
	</div>
</form>

<style>
	.info-editor {
		display: grid;
		gap: 40px;
		max-width: 720px;
	}

	.editor-part {
		display: grid;
		gap: 18px;
		padding-top: 24px;
		border-top: 1px solid var(--tcz-edge);
	}

	.editor-title {
		margin: 0;
		font-size: clamp(1.5rem, 4.6vw, 1.9rem);
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.editor-help {
		margin: -8px 0 0;
		color: var(--tcz-text-soft);
	}

	.editor-item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 8px;
		align-items: start;
		padding-bottom: 22px;
		border-bottom: 1px solid var(--tcz-edge);
	}

	.editor-fields {
		display: grid;
		gap: 14px;
	}
</style>
