<template>
  <ClientOnly>
    <div id="swagger-ui"></div>
    <template #fallback><p style="padding:2rem;font-family:sans-serif">Memuat dokumentasi API…</p></template>
  </ClientOnly>
</template>

<script setup lang="ts">
import 'swagger-ui-dist/swagger-ui.css'

useHead({ title: 'T-mail API Docs — Swagger UI' })

onMounted(async () => {
  const { default: SwaggerUIBundle } = await import('swagger-ui-dist/swagger-ui-es-bundle.js')
  SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui', deepLinking: true })
})
</script>
