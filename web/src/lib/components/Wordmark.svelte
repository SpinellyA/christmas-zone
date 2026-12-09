<!--
	"TheChristmasZone" in Overpass, with "Christmas" set apart in a light weight so the run-together name stays readable.
	`monogram` = the short "TCZ" form, for the slim bar. Both end in the one sodium light: the TCZ House.
	A parent can resize it by setting --wordmark-size.
-->
<script lang="ts">
	interface Props {
		monogram?: boolean;
		large?: boolean;
	}

	let { monogram = false, large = false }: Props = $props();
</script>

<a href="/" class="wordmark" class:wordmark--large={large} aria-label="TheChristmasZone, home">
	{#if monogram}
		<span>TCZ</span>
	{:else}
		<span>The</span><span class="wordmark-light-weight">Christmas</span><span>Zone</span>
	{/if}
	<span class="wordmark-house" aria-hidden="true"></span>
</a>

<style>
	.wordmark {
		display: inline-flex;
		align-items: baseline;
		font-family: var(--tcz-font-display);
		font-size: var(--wordmark-size, 1.25rem);
		font-weight: 800;
		letter-spacing: -0.01em;
		line-height: 1;
		color: var(--tcz-text);
		text-decoration: none;
	}

	.wordmark-light-weight {
		font-weight: 300;
	}

	/* The house light, sitting on the baseline like a full stop. */
	.wordmark-house {
		width: 0.26em;
		height: 0.26em;
		margin-left: 0.12em;
		border-radius: 50%;
		background: var(--tcz-sodium);
	}

	.wordmark--large {
		font-size: clamp(2rem, 8vw, 3rem);
		letter-spacing: -0.025em;
	}
</style>
