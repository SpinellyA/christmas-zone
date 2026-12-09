<!--
	What went wrong with a form (a wrong code, a lockout, a refused invite), said plainly under it.
	A hollow city-white light in front: a light that didn't switch on. Read out as soon as it appears.
-->
<script lang="ts">
	interface Props {
		message: string;
		/** So a field can point at it with aria-describedby. */
		id?: string;
	}

	let { message, id }: Props = $props();
</script>

<p {id} class="form-problem" role="alert">
	<span class="form-problem-light" aria-hidden="true"></span><span>{message}</span>
</p>

<style>
	.form-problem {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		max-width: 46ch;
		font-size: 0.95rem;
		font-weight: 600;
		line-height: 1.45;
		color: var(--tcz-text);
	}

	.form-problem-light {
		flex: none;
		width: 8px;
		height: 8px;
		border: 1px solid var(--tcz-city);
		border-radius: 50%;
		transform: translateY(-1px);
	}
</style>
