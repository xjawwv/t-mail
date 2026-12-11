import { database } from '../utils/db'

export default defineEventHandler(async (event) => {
  const address = getQuery(event).address
  if (typeof address !== 'string' || !/^[a-z0-9._-]{1,64}@[a-z0-9.-]+$/.test(address)) {
    throw createError({ statusCode: 400, statusMessage: 'Alamat email tidak valid.' })
  }
  const db = await database()
  const [boxes] = await db.execute<any[]>('SELECT address, expires_at FROM mailboxes WHERE address = ? AND expires_at > NOW()', [address])
  if (!boxes.length) throw createError({ statusCode: 404, statusMessage: 'Inbox tidak ditemukan atau sudah kedaluwarsa.' })
  const [messages] = await db.execute<any[]>('SELECT id, sender, subject, body, received_at FROM messages WHERE mailbox_address = ? ORDER BY received_at DESC', [address])
  return { address, expiresAt: boxes[0].expires_at, messages }
})
