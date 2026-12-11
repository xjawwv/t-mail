import { database } from '../utils/db'

const firstNames = ['budi', 'siti', 'andi', 'dewi', 'rizky', 'putri', 'bima', 'nadia', 'fajar', 'intan', 'dimas', 'ayla', 'galih', 'maya', 'husni', 'citra', 'reza', 'indah', 'yoga', 'sari']
const lastNames = ['santoso', 'wijaya', 'pratama', 'kurniawan', 'setiawan', 'saputra', 'hidayat', 'lestari', 'maulana', 'permata', 'nugroho', 'firmansyah', 'hastuti', 'wibowo', 'anggraini', 'susanto', 'rahman', 'utami']
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
const randomName = () => {
  const number = Math.random() < 0.5 ? '' : String(Math.floor(Math.random() * 1000)).padStart(2, '0')
  return `${pick(firstNames)}.${pick(lastNames)}${number}`
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const domains = String(config.emailDomains).split(',').map(domain => domain.trim().toLowerCase()).filter(Boolean)
  const body = await readBody<{ name?: string, domain?: string }>(event)
  const name = (body.name || randomName()).trim().toLowerCase()
  const domain = body.domain || domains[0]
  if (!/^[a-z0-9._-]{1,64}$/.test(name) || !domains.includes(domain)) {
    throw createError({ statusCode: 400, statusMessage: 'Nama atau domain email tidak valid.' })
  }
  const address = `${name}@${domain}`
  const db = await database()
  await db.execute('INSERT INTO mailboxes (address, expires_at) VALUES (?, DATE_ADD(NOW(), INTERVAL 1 HOUR)) ON DUPLICATE KEY UPDATE expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR)', [address])
  return { address, expiresAt: new Date(Date.now() + 3600_000).toISOString(), messages: [] }
})
