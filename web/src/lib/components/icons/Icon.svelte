<!-- A drawn icon by name. Decorative by default (hidden from screen readers); pass a label when the icon is the only content. -->
<script lang="ts">
	import { icons, type IconName } from './iconRegistry.ts';

	interface Props {
		name: IconName;
		size?: number;
		label?: string;
	}

	let { name, size = 18, label }: Props = $props();

	const Glyph = $derived(icons[name]);
</script>

<Glyph
	{size}
	strokeWidth={1.75}
	aria-hidden={label ? undefined : 'true'}
	aria-label={label}
	role={label ? 'img' : undefined}
	class="icon"
/>
