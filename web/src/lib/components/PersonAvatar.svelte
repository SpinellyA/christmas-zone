<!--
	How a person appears anywhere on the site: their profile photo, round, with a sliver of black between it and a
	ring in their own colour. No photo, or a photo that won't load, shows the standard default PFP instead.

	People are lights, so everyone glows their own colour (`person.color`): a 1–2px ring plus a tight halo that
	scales with the avatar. It's a light's halo, not a haze.
	- Invited people (not in yet) get a dashed ring at low strength, no halo, and a dimmed, colourless picture.
	- `lit` turns the glow all the way up (a big moment: joining, a reveal, the leader on the TV).
	- A parent can turn it up on hover or focus by setting --person-lift: 1.
	Colour is never the only cue: names, "That's you" lines and the dashed ring carry the meaning.
-->
<script lang="ts">
	import { shownPhotoUrl } from '#lib/features/participants/avatarPhoto.ts';
	import { glowColorOrFallback } from '#lib/features/participants/glowColor.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import DefaultPfp from './DefaultPfp.svelte';

	interface Props {
		/** Only what the picture needs, so a preview (a new invite, the join greeting) can be drawn too. */
		person: Pick<Participant, 'tag' | 'photoUrl' | 'status' | 'color'>;
		/** Width as any CSS length ("44px", "var(--crew-avatar)", "3em"). It's a square. */
		size?: string;
		/** The glow at full strength, as if lifted. */
		lit?: boolean;
	}

	let { person, size = '44px', lit = false }: Props = $props();

	let brokenPhotoUrl: string | null = $state(null);

	const photoUrl = $derived(shownPhotoUrl(person.photoUrl, brokenPhotoUrl));
	const isInvited = $derived(person.status === 'Invited');
	const color = $derived(glowColorOrFallback(person.color));
</script>

<span
	class="person-avatar"
	class:person-avatar--lit={lit}
	class:person-avatar--invited={isInvited}
	class:person-avatar--default={!photoUrl}
	style:--person-size={size}
	style:--person-color={color}
>
	<span class="person-avatar-face">
		{#if photoUrl}
			<img
				src={photoUrl}
				alt={person.tag}
				loading="lazy"
				decoding="async"
				draggable="false"
				onerror={() => (brokenPhotoUrl = photoUrl)}
			/>
		{:else}
			<DefaultPfp label={person.tag} />
		{/if}
	</span>
</span>

<style>
	.person-avatar {
		/* 0 at rest, 1 when a parent lifts it (hover, focus) or the avatar is `lit`. */
		--glow-lift: var(--person-lift, 0);
		/* The halo's reach grows with the avatar: about a tenth of its width, never under 3px or over 20px. */
		--glow-reach: clamp(3px, calc(var(--person-size) * (0.1 + var(--glow-lift) * 0.06)), 20px);
		display: inline-block;
		flex: none;
		box-sizing: border-box;
		width: var(--person-size);
		height: var(--person-size);
		padding: clamp(1.5px, calc(var(--person-size) * 0.05), 5px);
		/* 1px on small avatars, 2px from about 56px up. */
		border: clamp(1px, calc(var(--person-size) * 0.024), 2px) solid
			color-mix(in srgb, var(--tcz-city) calc(var(--glow-lift) * 35%), var(--person-color));
		border-radius: 50%;
		/* A light's halo: a bright tight core, then a short soft falloff in their colour. */
		box-shadow:
			0 0 calc(var(--glow-reach) * 0.35)
				color-mix(in srgb, var(--person-color) calc(55% + var(--glow-lift) * 30%), transparent),
			0 0 var(--glow-reach)
				color-mix(in srgb, var(--person-color) calc(28% + var(--glow-lift) * 22%), transparent);
		transition:
			border-color 0.2s var(--tcz-ease),
			box-shadow 0.2s var(--tcz-ease);
	}

	.person-avatar--lit {
		--glow-lift: 1;
	}

	.person-avatar-face {
		display: block;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 50%;
		background: var(--tcz-slate);
		transition: filter 0.2s var(--tcz-ease);
	}

	.person-avatar-face img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* Seen at night: a touch darker and calmer, never recoloured. Lifts to full brightness on hover. */
		filter: brightness(calc(0.9 + var(--glow-lift) * 0.1)) saturate(0.85) contrast(1.04);
		transition: filter 0.2s var(--tcz-ease);
		user-select: none;
	}

	/* Not in yet: their colour as a faint dashed ring, no halo, and a dim, colourless picture. */
	.person-avatar--invited {
		border-style: dashed;
		border-color: color-mix(
			in srgb,
			var(--person-color) calc(55% + var(--person-lift, 0) * 25%),
			transparent
		);
		box-shadow: none;
	}

	.person-avatar--invited .person-avatar-face {
		filter: grayscale(1) brightness(0.7);
	}
</style>
