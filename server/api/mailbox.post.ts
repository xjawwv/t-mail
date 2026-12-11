import { database } from '../utils/db'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const domains = String(config.emailDomains).split(',').map(domain => domain.trim().toLowerCase()).filter(Boolean)
  const body = await readBody<{ name?: string, domain?: string }>(event)
  const name = (body.name || `${['nova', 'lunar', 'pixel', 'comet'][Math.floor(Math.random() * 4)]}.${Math.random().toString(36).slice(2, 8)}`).trim().toLowerCase()
  const domain = body.domain || domains[0]
  if (!/^[a-z0-9._-]{1,64}$/.test(name) || !domains.includes(domain)) {
    throw createError({ statusCode: 400, statusMessage: 'Nama atau domain email tidak valid.' })
  }
  const address = `${name}@${domain}`
  const db = await database()
  await db.execute('INSERT INTO mailboxes (address, expires_at) VALUES (?, DATE_ADD(NOW(), INTERVAL 1 HOUR)) ON DUPLICATE KEY UPDATE expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR)', [address])
  return { address, expiresAt: new Date(Date.now() + 3600_000).toISOString(), messages: [] }
})
