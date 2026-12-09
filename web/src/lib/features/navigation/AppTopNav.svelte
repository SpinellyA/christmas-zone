<!--
	Desktop navigation (960px and up): the phone tab bar's main pages as text links, the rest grouped under "More",
	and the viewer's own photo, which opens their player card. Phones hide this and use the bottom tab bar.
	The page you're on is marked by a lit dot under its name.
-->
<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import { page } from '$app/state';
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { isActiveNavItem, moreSectionsFor, navItems } from './navItems.ts';

	interface Props {
		viewer: Participant;
	}

	let { viewer }: Props = $props();

	/** The phone tab bar's pages, minus Home (the wordmark already goes home). */
	const mainItems = navItems.filter((item) => item.inTabBar && item.href !== '/');
	const moreSections = $derived(moreSectionsFor(viewerSession.isHost));
</script>

<nav class="top-nav" aria-label="Main">
	{#each mainItems as item (item.href)}
		{@const isActive = isActiveNavItem(item, page.url.pathname)}
		<a
			class="top-nav-link"
			class:top-nav-link--active={isActive}
			href={item.href}
			aria-current={isActive ? 'page' : undefined}
		>
			{item.title}
		</a>
	{/each}

	<DropdownMenu.Root>
		<DropdownMenu.Trigger class="top-nav-link top-nav-more">
			More <Icon name="chevron-down" size={16} />
		</DropdownMenu.Trigger>
		<DropdownMenu.Portal>
			<DropdownMenu.Content class="tcz-menu" align="end" sideOffset={10}>
				{#each moreSections as group (group.section)}
					<DropdownMenu.Group>
						<DropdownMenu.GroupHeading class="tcz-menu-heading">
							{group.title}
						</DropdownMenu.GroupHeading>
						{#each group.items as item (item.href)}
							<DropdownMenu.Item class="tcz-menu-item">
								{#snippet child({ props })}
									<a {...props} href={item.href}><Icon name={item.icon} />{item.title}</a>
								{/snippet}
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.Group>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>

	<a href="/participants/{viewer.slug}" class="top-nav-me" aria-label="Your player card">
		<PersonAvatar person={viewer} size="32px" />
	</a>
</nav>

<style>
	.top-nav {
		display: none;
		align-items: center;
		gap: 2px;
	}

	@media (min-width: 960px) {
		.top-nav {
			display: flex;
		}
	}

	.top-nav :global(.top-nav-link) {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 10px 12px 8px;
		border: 0;
		background: none;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
		text-decoration: none;
		cursor: pointer;
		transition: color 0.2s;
	}

	.top-nav :global(.top-nav-link:hover),
	.top-nav :global(.top-nav-more[data-state='open']) {
		color: var(--tcz-text);
	}

	.top-nav-link--active {
		color: var(--tcz-text);
	}

	/* A lit dot under the page you're on. */
	.top-nav-link--active::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 4px;
		height: 4px;
		margin-left: -2px;
		border-radius: 50%;
		background: var(--tcz-city);
	}

	.top-nav-me {
		display: inline-flex;
		margin-left: 12px;
		padding: 2px;
	}

	.top-nav-me:hover {
		--person-lift: 1;
	}
</style>
