import { SMTPServer } from 'smtp-server'
import { simpleParser } from 'mailparser'
import mysql from 'mysql2/promise'

const domains = String(process.env.NUXT_EMAIL_DOMAINS || process.env.EMAIL_DOMAINS || '')
  .split(',').map(domain => domain.trim().toLowerCase()).filter(Boolean)
const db = mysql.createPool({ uri: process.env.NUXT_DATABASE_URL, allowPublicKeyRetrieval: true })

const server = new SMTPServer({
  disabledCommands: ['AUTH'],
  authOptional: true,
  async onRcptTo(address, _session, callback) {
    const [local, domain, extra] = address.address.toLowerCase().split('@')
    if (!local || !domain || extra || !domains.includes(domain)) return callback(new Error('Recipient domain is not hosted'))
    try {
      const [rows] = await db.execute('SELECT address FROM mailboxes WHERE address = ? AND expires_at > NOW()', [address.address.toLowerCase()])
      callback(rows.length ? undefined : new Error('Mailbox not found or expired'))
    } catch (error) {
      callback(error)
    }
  },
  onData(stream, session, callback) {
    const chunks = []
    stream.on('data', chunk => chunks.push(chunk))
    stream.on('end', async () => {
      try {
        const message = await simpleParser(Buffer.concat(chunks))
        for (const recipient of session.envelope.rcptTo) {
          const address = recipient.address.toLowerCase()
          const [rows] = await db.execute('SELECT address FROM mailboxes WHERE address = ? AND expires_at > NOW()', [address])
          if (!rows.length) continue
          await db.execute('INSERT INTO messages (mailbox_address, sender, subject, body) VALUES (?, ?, ?, ?)', [address, message.from?.text || session.envelope.mailFrom?.address || 'unknown', message.subject || '(Tanpa subjek)', message.text || message.html || ''])
        }
        callback()
      } catch (error) {
        callback(error)
      }
    })
  },
})

server.on('error', error => console.error('SMTP server error:', error))
server.listen(25, '0.0.0.0', () => console.log('SMTP listening on port 25'))
