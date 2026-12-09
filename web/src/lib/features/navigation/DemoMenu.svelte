<!--
	Prototype-only controls: time travel, the Secret Santa state, switching who you are and fake announcements.
	With the API only time travel is left (it changes this screen's clock, nothing else): switching who you are
	skips the code, and the Secret Santa state and the news are real data that only the Host changes.
	Tucked into a small faint icon so it doesn't compete with the site. While the clock is faked it shows the preset's
	name next to a lit dot, so nobody mistakes a demo state for real time.
-->
<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import { goto } from '$app/navigation';
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import {
		announcementSimulator,
		areDemoToolsEnabled,
		secretSantaService
	} from '#lib/app/services.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { ClockPreset } from '#lib/features/clock/clockPreset.ts';
	import { clockPresets, findClockPreset } from '#lib/features/clock/clockPresets.ts';
	import {
		secretSantaStates,
		type SecretSantaState
	} from '#lib/features/secret-santa/secretSantaState.ts';

	let santaState: SecretSantaState = $state('Drawn');

	const isClockFaked = $derived(liveClock.preset !== 'RealTime');
	const presetLabel = $derived(findClockPreset(liveClock.preset).label);

	$effect(() => {
		if (!areDemoToolsEnabled) {
			return; // with the API the menu has no Secret Santa section (and a visitor couldn't read the state)
		}
		const refresh = async () => (santaState = await secretSantaService.getState());
		refresh();
		return secretSantaService.onStateChanged(refresh);
	});

	function usePreset(value: string) {
		liveClock.usePreset(value as ClockPreset);
	}

	function useSantaState(value: string) {
		secretSantaService.setState(value as SecretSantaState);
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="demo-trigger {isClockFaked ? 'demo-trigger--faked' : ''}"
		aria-label={isClockFaked ? `Demo controls (${presetLabel})` : 'Demo controls'}
	>
		<Icon name="tune" size={18} />
		{#if isClockFaked}<span class="demo-trigger-light" aria-hidden="true"></span><span>
				{presetLabel}
			</span>{/if}
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<DropdownMenu.Content class="tcz-menu" align="end" sideOffset={10}>
			<DropdownMenu.RadioGroup value={liveClock.preset} onValueChange={usePreset}>
				<DropdownMenu.GroupHeading class="tcz-menu-heading">
					Pretend it's…
				</DropdownMenu.GroupHeading>
				{#each clockPresets as option (option.preset)}
					<DropdownMenu.RadioItem class="tcz-menu-item" value={option.preset} closeOnSelect={false}>
						{#snippet children({ checked })}
							<span
								class="tcz-menu-radio"
								class:tcz-menu-radio--checked={checked}
								aria-hidden="true"
							></span>
							<span class="tcz-menu-option">
								<span>{option.label}</span>
								<span class="tcz-menu-option-detail">{option.description}</span>
							</span>
						{/snippet}
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>

			<!-- The rest is mock data only: with the API, the Secret Santa state and the news are real and the Host's. -->
			{#if areDemoToolsEnabled}
				<DropdownMenu.Separator class="tcz-menu-separator" />

				<DropdownMenu.RadioGroup value={santaState} onValueChange={useSantaState}>
					<DropdownMenu.GroupHeading class="tcz-menu-heading">
						Secret Santa is…
					</DropdownMenu.GroupHeading>
					{#each secretSantaStates as option (option.state)}
						<DropdownMenu.RadioItem
							class="tcz-menu-item"
							value={option.state}
							closeOnSelect={false}
						>
							{#snippet children({ checked })}
								<span
									class="tcz-menu-radio"
									class:tcz-menu-radio--checked={checked}
									aria-hidden="true"
								></span>
								<span>{option.label}</span>
							{/snippet}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>

				<DropdownMenu.Separator class="tcz-menu-separator" />

				<DropdownMenu.Item class="tcz-menu-item" onSelect={() => goto('/join')}>
					<Icon name="switch-user" /> Switch who you are
				</DropdownMenu.Item>
				<DropdownMenu.Item class="tcz-menu-item" onSelect={() => announcementSimulator.simulate()}>
					<Icon name="megaphone" /> Simulate new announcement
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
	:global(.demo-trigger) {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 40px;
		min-height: 40px;
		justify-content: center;
		padding: 0 8px;
		border: 0;
		border-radius: var(--tcz-radius-control);
		background: none;
		color: var(--tcz-text-faint);
		font-size: 0.75rem;
		white-space: nowrap;
		cursor: pointer;
		transition: color 0.2s;
	}

	:global(.demo-trigger:hover),
	:global(.demo-trigger[data-state='open']) {
		color: var(--tcz-text);
	}

	:global(.demo-trigger--faked),
	:global(.demo-trigger--faked:hover) {
		color: var(--tcz-text);
	}

	:global(.demo-trigger-light) {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--tcz-led);
	}
</style>
