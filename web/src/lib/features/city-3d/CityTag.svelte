<!--
	A label over the city: a hairline leader up from a point (a friend's tower or pin, the TCZ House) to a tag on a
	patch of black sky, so no city light runs into the words. Purely visual: the same names live in the crew list.
	- The anchor is any CSS length: pixels over the map, percentages of the photo (so it's right in prerendered HTML).
	- `shift` makes it ride the photo's parallax like the pins do (photoFrame.ts depth).
	- `tone="house"` is the TCZ House (sodium detail line); `beacon` adds the slow ring that opens out while it's Live.
	- `color` is a friend's own glow colour: a small light before their name.
-->
<script lang="ts">
	interface Props {
		x: string;
		y: string;
		/** How long the leader is, in px. */
		leader: number;
		/** Which way the tag reads from the leader. */
		side?: 'right' | 'left';
		/** How much the tag moves with the photo's lean (0 for the map). */
		shift?: number;
		title: string;
		detail: string;
		/** A time after the detail words, set as a measurement ("7:00 PM"). */
		detailTime?: string | null;
		photoUrl?: string | null;
		tone?: 'friend' | 'yours' | 'house' | 'invited';
		color?: string | null;
		beacon?: boolean;
	}

	let {
		x,
		y,
		leader,
		side = 'right',
		shift = 0,
		title,
		detail,
		detailTime = null,
		photoUrl = null,
		tone = 'friend',
		color = null,
		beacon = false
	}: Props = $props();
</script>

<div
	class="tag tag--{tone} tag--{side}"
	style:--x={x}
	style:--y={y}
	style:--leader="{leader}px"
	style:--shift={shift}
	style:--person={color}
	aria-hidden="true"
>
	{#if beacon}
		<span class="tag-beacon"></span>
	{/if}
	<span class="tag-leader" data-arrival-part={tone === 'house' ? 'house-leader' : undefined}></span>
	<span class="tag-body" data-arrival-part={tone === 'house' ? 'house-label' : undefined}>
		{#if photoUrl}
			<img class="tag-photo" src={photoUrl} alt="" width="34" height="34" />
		{/if}
		<span class="tag-text">
			<span class="tag-title">
				{#if color}<span class="tag-light"></span>{/if}{title}
			</span>
			<span class="tag-detail">
				{detail}{#if detailTime}<span class="tag-time">{detailTime}</span>{/if}
			</span>
		</span>
	</span>
</div>

<style>
	/* A zero-size anchor at the point; the leader and tag are drawn up from it. It rides the photo's lean. */
	.tag {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: 0;
		height: 0;
		translate: calc(var(--lean-x, 0px) * var(--shift)) calc(var(--lean-y, 0px) * var(--shift));
		pointer-events: none;
		z-index: 2;
	}

	.tag-leader {
		position: absolute;
		left: -0.5px;
		bottom: 6px;
		width: 1px;
		height: var(--leader);
		background: var(--tcz-slate-bright);
	}

	.tag-body {
		position: absolute;
		bottom: calc(var(--leader) + 6px);
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 10px 4px 11px;
		background: var(--tcz-sky);
		outline: 6px solid var(--tcz-sky);
		white-space: nowrap;
	}

	.tag--right .tag-body {
		left: -0.5px;
		border-left: 1px solid var(--tcz-slate-bright);
	}

	.tag--left .tag-body {
		right: -0.5px;
		border-right: 1px solid var(--tcz-slate-bright);
		text-align: right;
	}

	.tag-photo {
		width: 34px;
		height: 34px;
		border-radius: var(--tcz-radius-small);
		object-fit: cover;
	}

	.tag-text {
		display: grid;
		gap: 3px;
	}

	.tag-title {
		display: flex;
		align-items: center;
		gap: 7px;
		font-size: 0.95em;
		font-weight: 700;
		line-height: 1.1;
		color: var(--tcz-text);
	}

	.tag--left .tag-title {
		justify-content: flex-end;
	}

	/* The friend's own light: their colour, with the tight halo lights are allowed. */
	.tag-light {
		flex: none;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--person);
		box-shadow: 0 0 6px 1px color-mix(in srgb, var(--person) 60%, transparent);
	}

	.tag--invited .tag-light {
		background: transparent;
		border: 1px solid var(--person);
		box-shadow: none;
	}

	.tag-detail {
		font-size: 0.82em;
		font-weight: 600;
		line-height: 1.2;
		color: var(--tcz-text-soft);
	}

	.tag-time {
		margin-left: 0.5em;
		font-family: var(--tcz-font-data);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.tag--house .tag-detail {
		color: var(--tcz-sodium);
	}

	.tag--invited .tag-title,
	.tag--invited .tag-detail {
		color: var(--tcz-text-faint);
	}

	/* The House while Live: a hairline ring opening out from the roof and fading, every 3.2 seconds. */
	.tag-beacon {
		position: absolute;
		left: 0;
		top: 0;
		width: 30px;
		height: 30px;
		border: 1px solid var(--tcz-sodium);
		border-radius: 50%;
		opacity: 0;
		transform: translate(-50%, -50%);
	}

	@media (prefers-reduced-motion: no-preference) {
		.tag-body {
			animation: tag-in 0.3s var(--tcz-ease) both;
		}

		.tag-beacon {
			animation: beacon 3.2s cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
		}
	}

	@keyframes tag-in {
		from {
			opacity: 0;
			transform: translateY(4px);
		}
	}

	@keyframes beacon {
		0% {
			opacity: 0.8;
			width: 30px;
			height: 30px;
		}
		100% {
			opacity: 0;
			width: 140px;
			height: 140px;
		}
	}
</style>
