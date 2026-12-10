<!-- Admin → Wishlists (Host only): everyone's wishlists, without saying whose. -->
<script lang="ts">
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import AnonymousWishlists from '#lib/features/secret-santa/AnonymousWishlists.svelte';
</script>

<svelte:head>
	<title>Wishlists · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin" class="link-row back-link"><Icon name="arrow-left" /> Host tools</a>
	<PageHeader title="Wishlists" signpost="No names attached">
		What everyone's hoping for. The order is shuffled every time, so it doesn't give anyone away.
	</PageHeader>

	<HostGate>
		<AnonymousWishlists />
	</HostGate>
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}
</style>
