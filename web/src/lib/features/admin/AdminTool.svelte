<!-- One Host tool on the Admin page: a hairline above, a bold title, a line of help, then the controls. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		help: string;
		children: Snippet;
	}

	let { title, help, children }: Props = $props();
	const id = $props.id();
</script>

<section class="admin-tool" aria-labelledby={id}>
	<h2 {id} class="admin-title">{title}</h2>
	<p class="admin-help">{help}</p>
	{@render children()}
</section>

<style>
	.admin-tool {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;
		padding-top: 24px;
		border-top: 1px solid var(--tcz-edge);
	}

	.admin-title {
		margin: 0;
		font-size: clamp(1.5rem, 4.6vw, 1.9rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	.admin-help {
		margin: -4px 0 6px;
		max-width: 46ch;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}

	/* Forms inside a tool stack their fields. */
	.admin-tool :global(form) {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
</style>
