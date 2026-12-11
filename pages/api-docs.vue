<template>
  <main class="api-docs min-h-screen bg-dark-surface text-dark-on-surface">
    <header class="border-b border-dark-outline-variant bg-dark-surface-container-low">
      <div class="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-4">
        <NuxtLink to="/" class="font-headline text-xl font-semibold text-dark-on-surface">T-mail <span class="text-dark-primary">API</span></NuxtLink>
        <NuxtLink to="/" class="rounded border border-dark-outline-variant px-4 py-2 text-sm hover:bg-dark-surface-container-high">Kembali ke inbox</NuxtLink>
      </div>
    </header>
    <section class="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <ClientOnly>
        <div id="swagger-ui"></div>
        <template #fallback><p class="py-8 text-dark-on-surface-variant">Memuat dokumentasi API…</p></template>
      </ClientOnly>
    </section>
  </main>
</template>

<script setup lang="ts">
import 'swagger-ui-dist/swagger-ui.css'

useHead({ title: 'T-mail API Docs — Swagger UI' })

onMounted(async () => {
  const { default: SwaggerUIBundle } = await import('swagger-ui-dist/swagger-ui-es-bundle.js')
  SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui', deepLinking: true })
})
</script>

<style>
.api-docs #swagger-ui { color: #e0e2ea; }
.api-docs #swagger-ui .wrapper { max-width: none; padding: 0; }
.api-docs #swagger-ui .info h1, .api-docs #swagger-ui .info p, .api-docs #swagger-ui .info li,
.api-docs #swagger-ui .opblock-tag, .api-docs #swagger-ui .opblock-tag small,
.api-docs #swagger-ui .opblock-summary-description, .api-docs #swagger-ui .parameter__name,
.api-docs #swagger-ui .parameter__type, .api-docs #swagger-ui label,
.api-docs #swagger-ui .response-col_status, .api-docs #swagger-ui .response-col_description,
.api-docs #swagger-ui .model-title, .api-docs #swagger-ui section.models h4 { color: #e0e2ea !important; }
.api-docs #swagger-ui .scheme-container, .api-docs #swagger-ui .opblock,
.api-docs #swagger-ui section.models, .api-docs #swagger-ui .model-container,
.api-docs #swagger-ui .opblock-body, .api-docs #swagger-ui .responses-wrapper,
.api-docs #swagger-ui .model-box, .api-docs #swagger-ui table thead tr,
.api-docs #swagger-ui .opblock .opblock-section-header { background: #1c2025 !important; box-shadow: none; }
.api-docs #swagger-ui .opblock { border-color: #404752; }
.api-docs #swagger-ui .opblock .opblock-section-header { border-color: #404752; }
.api-docs #swagger-ui input, .api-docs #swagger-ui textarea, .api-docs #swagger-ui select,
.api-docs #swagger-ui .parameter__extension, .api-docs #swagger-ui .highlight-code,
.api-docs #swagger-ui .microlight { background: #101419 !important; color: #e0e2ea !important; border-color: #404752 !important; }
.api-docs #swagger-ui .opblock-description-wrapper p, .api-docs #swagger-ui .response-col_description__inner p,
.api-docs #swagger-ui .markdown p, .api-docs #swagger-ui .markdown li { color: #c0c7d3; }
.api-docs #swagger-ui .btn { color: #e0e2ea; border-color: #667080; }
.api-docs #swagger-ui .servers-title, .api-docs #swagger-ui .servers > label { color: #c0c7d3; }
.api-docs #swagger-ui .model-box-control, .api-docs #swagger-ui .model-box-control:focus { color: #9ecaff; }
</style>
