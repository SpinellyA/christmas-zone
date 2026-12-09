<!--
	The standard default PFP: the same picture for everyone who has no photo (or whose photo won't load).
	A plain head-and-shoulders silhouette in bright slate on a near-black disc, like someone standing
	against the night sky. No initials, no face. Inside a PersonAvatar the disc and figure pick up a faint
	tint of the person's colour (`--person-color`), the way a light colours the dark around it.
	The parent clips it to a circle.
-->
<script lang="ts">
	interface Props {
		/** Who it stands in for, read out as the picture's name. */
		label: string;
	}

	let { label }: Props = $props();
</script>

<svg class="default-pfp" viewBox="0 0 100 100" role="img" aria-label={label} focusable="false">
	<rect class="default-pfp-disc" width="100" height="100" />
	<circle class="default-pfp-figure" cx="50" cy="40" r="17" />
	<path class="default-pfp-figure" d="M14 104 C14 76 30 63 50 63 C70 63 86 76 86 104 Z" />
</svg>

<style>
	.default-pfp {
		display: block;
		width: 100%;
		height: 100%;
	}

	.default-pfp-disc {
		fill: color-mix(
			in srgb,
			var(--person-color, var(--tcz-slate)) 16%,
			color-mix(in srgb, var(--tcz-slate) 20%, var(--tcz-sky))
		);
	}

	.default-pfp-figure {
		fill: color-mix(in srgb, var(--person-color, var(--tcz-slate-bright)) 22%, var(--tcz-slate-bright));
	}
</style>
