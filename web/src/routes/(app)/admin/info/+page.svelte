<!-- Admin → Info page (Host only): the house's map link, then the topics and questions. -->
<script lang="ts">
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import InfoEditor from '#lib/features/info/InfoEditor.svelte';
	import HouseLinkForm from '#lib/features/location/HouseLinkForm.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Info page · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin" class="link-row back-link"><Icon name="arrow-left" /> Host tools</a>
	<PageHeader title="Info page" signpost="What your friends should know">
		Leave it empty until you've decided. Friends see it once they're signed in.
	</PageHeader>

	<HostGate>
		<div class="info-admin">
			<HouseLinkForm houseMapUrl={data.venue.houseMapUrl} />
			<InfoEditor sections={data.sections} faq={data.faq} />
		</div>
	</HostGate>
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	.info-admin {
		display: grid;
		gap: 48px;
	}
</style>
