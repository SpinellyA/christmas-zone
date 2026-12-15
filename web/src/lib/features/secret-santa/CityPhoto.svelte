<!-- The site's photo of Cebu from Busay, filling whatever box it's put in. Decoration for the Secret Santa cards. -->
<script lang="ts">
	import { PHOTO_CROPS } from '#lib/features/city-3d/photoFrame.ts';
</script>

<picture>
	<source type="image/avif" srcset={PHOTO_CROPS.phone.avif} />
	<img src={PHOTO_CROPS.phone.webp} alt="" draggable="false" />
</picture>

<style>
	picture {
		position: absolute;
		inset: 0;
	}

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 58% 50%;
	}
</style>
