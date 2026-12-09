<!--
	The page's <title> plus the Open Graph and Twitter tags, so a shared link shows a proper preview card.
	Public pages are prerendered, so these tags are in the real HTML that chat apps and socials read.
-->
<script lang="ts">
	interface Props {
		title: string;
		description: string;
		/** "website" for the landing page, "profile" for a player card. */
		type?: 'website' | 'profile';
	}

	let { title, description, type = 'website' }: Props = $props();

	// TODO(og-image): there's no preview image yet. When the real group photo or a designed card exists, add
	// <meta property="og:image"> and <meta name="twitter:image"> with an ABSOLUTE url (it needs the live domain too),
	// and switch twitter:card to "summary_large_image". Don't point these at a made-up image.
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:site_name" content="TheChristmasZone" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
</svelte:head>
