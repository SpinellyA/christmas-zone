<!--
	Info & FAQ: everything open on the page, one chapter per topic, so it reads in one go.
	On desktop each title stays put on the left while its points scroll by.
-->
<script lang="ts">
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { sectionIdOf } from '#lib/features/info/sectionId.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Info & FAQ · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Before you come" title="Info & FAQ">
		What to wear, what to bring, and how the night works.
	</PageHeader>

	{#if data.sections.length === 0 && data.faq.length === 0}
		<p class="empty-line">Nothing here yet. The Host is still working out the details.</p>
	{/if}

	{#each data.sections as section, index (index)}
		<section
			class="chapter chapter--split"
			class:info-first={index === 0}
			aria-labelledby={sectionIdOf(section.title)}
		>
			<h2 id={sectionIdOf(section.title)} class="chapter-title">{section.title}</h2>
			<div>
				{#if section.headline}
					<p class="info-headline">{section.headline}</p>
				{/if}
				<ul class="info-points">
					{#each section.points as point, pointIndex (pointIndex)}
						<li>{point}</li>
					{/each}
				</ul>
			</div>
		</section>
	{/each}

	{#if data.faq.length > 0}
		<section class="chapter chapter--split" aria-labelledby="faq">
			<h2 id="faq" class="chapter-title">Questions</h2>
			<dl class="faq">
				{#each data.faq as item, faqIndex (faqIndex)}
					<div class="faq-item">
						<dt class="row-title">{item.question}</dt>
						<dd class="row-meta">{item.answer}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}
</div>

<style>
	/* The first topic follows the header closely; later ones get the full chapter gap. */
	.info-first {
		margin-top: 0;
	}

	.info-headline {
		margin: 0 0 20px;
		font-size: clamp(1.7rem, 5.6vw, 2.4rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.025em;
	}

	/* Each point hangs off a small light, like a string of bulbs down the page. */
	.info-points {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.info-points li {
		position: relative;
		padding: 14px 0 14px 24px;
		font-size: clamp(1.05rem, 3vw, 1.2rem);
		line-height: 1.5;
		color: var(--tcz-text);
		text-wrap: pretty;
	}

	.info-points li + li {
		border-top: 1px solid var(--tcz-edge);
	}

	.info-points li:first-child {
		padding-top: 0;
	}

	.info-points li::before {
		content: '';
		position: absolute;
		left: 2px;
		top: calc(14px + 0.62em);
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--tcz-led);
	}

	.info-points li:first-child::before {
		top: 0.62em;
	}

	.faq {
		margin: 0;
	}

	.faq-item {
		padding: 18px 0;
	}

	.faq-item:first-child {
		padding-top: 0;
	}

	.faq-item + .faq-item {
		border-top: 1px solid var(--tcz-edge);
	}

	.faq-item dd {
		margin: 6px 0 0;
		max-width: 56ch;
		font-size: 1rem;
	}
</style>
