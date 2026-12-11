export default defineEventHandler(() => String(useRuntimeConfig().emailDomains).split(',').map(domain => domain.trim().toLowerCase()).filter(Boolean))
