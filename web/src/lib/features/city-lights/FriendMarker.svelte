<!--
	One friend as a light in the city. Goes inside <CityLights>. When highlighted (their name is hovered or focused
	in the list, or the light itself is hovered) it brightens and shows their name on a hairline leader.
	The real, keyboard-reachable links live in the crew list; this light is a mouse shortcut to the same card.
-->
<script lang="ts">
	import type { FriendLight } from './friendLights.ts';

	interface Props {
		light: FriendLight;
		href: string;
		isHighlighted: boolean;
		/** The signed-in friend's own light is sodium. */
		isYours?: boolean;
		onhover?: (slug: string | null) => void;
	}

	let { light, href, isHighlighted, isYours = false, onhover }: Props = $props();
</script>

<a
	{href}
	class="friend"
	class:friend--on={isHighlighted}
	class:friend--yours={isYours}
	style:--x={light.x}
	style:--y={light.y}
	tabindex="-1"
	aria-hidden="true"
	onpointerenter={() => onhover?.(light.slug)}
	onpointerleave={() => onhover?.(null)}
>
	<span class="friend-ring"></span>
	<span class="friend-light"></span>
	<span class="friend-tag">{light.label}</span>
</a>

<style>
	/* A generous invisible hit area centred on the light. */
	.friend {
		position: absolute;
		left: calc(var(--x) * 100%);
		top: calc(var(--y) * 100%);
		z-index: 1;
		width: 28px;
		height: 28px;
		transform: translate(-50%, -50%);
		color: inherit;
		text-decoration: none;
	}

	.friend-light,
	.friend-ring {
		position: absolute;
		left: 50%;
		top: 50%;
		border-radius: 50%;
		transform: translate(-50%, -50%);
		transition:
			width 0.35s var(--tcz-ease),
			height 0.35s var(--tcz-ease),
			opacity 0.35s var(--tcz-ease),
			background-color 0.35s;
	}

	/* A friend's light is a touch bigger than the city's and always ringed, so the twelve can be found. */
	.friend-light {
		width: 6px;
		height: 6px;
		background: var(--tcz-city);
	}

	.friend-ring {
		width: 14px;
		height: 14px;
		border: 1px solid var(--tcz-city);
		opacity: 0.35;
	}

	.friend-tag {
		position: absolute;
		left: 50%;
		bottom: calc(100% + 6px);
		padding: 0 0 18px 8px;
		border-left: 1px solid var(--tcz-slate-bright);
		font-size: 0.9rem;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
		color: var(--tcz-text);
		opacity: 0;
		transform: translateY(4px);
		transition:
			opacity 0.25s var(--tcz-ease),
			transform 0.35s var(--tcz-ease);
		pointer-events: none;
	}

	.friend--yours .friend-light {
		background: var(--tcz-sodium);
	}

	.friend--yours .friend-ring {
		border-color: var(--tcz-sodium);
	}

	.friend--yours .friend-tag {
		color: var(--tcz-sodium);
	}

	.friend--on .friend-light {
		width: 9px;
		height: 9px;
	}

	.friend--on .friend-ring {
		width: 26px;
		height: 26px;
		opacity: 0.8;
	}

	.friend--on .friend-tag {
		opacity: 1;
		transform: none;
	}
</style>
