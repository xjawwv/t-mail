export default defineEventHandler(() => ({
  openapi: '3.0.3',
  info: {
    title: 'T-mail Public API',
    version: '1.0.0',
    description: 'API publik T-mail untuk membuat inbox sementara dan membaca pesan yang masuk. Inbox berlaku selama satu jam; membuat alamat yang sama akan memperpanjang masa berlakunya.',
  },
  servers: [{ url: '/api', description: 'T-mail API' }],
  paths: {
    '/domains': {
      get: {
        summary: 'Daftar domain email yang tersedia',
        responses: {
          '200': { description: 'Daftar domain', content: { 'application/json': { schema: { type: 'array', items: { type: 'string', example: 't-mail.io' } } } } },
        },
      },
    },
    '/mailbox': {
      post: {
        summary: 'Buat atau perpanjang inbox sementara',
        description: 'Nama dan domain opsional. Jika nama tidak diberikan, nama manusia akan dibuat otomatis. POST untuk alamat yang sudah ada memperpanjang expiry menjadi satu jam.',
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string', maxLength: 64, pattern: '^[a-z0-9._-]{1,64}$', example: 'budi.santoso' }, domain: { type: 'string', example: 't-mail.io' } } } } },
        },
        responses: {
          '200': { description: 'Inbox dibuat/diperpanjang', content: { 'application/json': { schema: { $ref: '#/components/schemas/Mailbox' } } } },
          '400': { description: 'Nama atau domain tidak valid' },
        },
      },
      get: {
        summary: 'Baca pesan dalam inbox',
        description: 'Hanya inbox aktif yang belum kedaluwarsa yang dapat dibaca. Tidak memperpanjang masa berlaku.',
        parameters: [{ name: 'address', in: 'query', required: true, schema: { type: 'string', example: 'budi.santoso@t-mail.io' } }],
        responses: {
          '200': { description: 'Inbox dan pesan', content: { 'application/json': { schema: { $ref: '#/components/schemas/Mailbox' } } } },
          '400': { description: 'Alamat tidak valid' },
          '404': { description: 'Inbox tidak ditemukan atau kedaluwarsa' },
        },
      },
    },
  },
  components: {
    schemas: {
      Mailbox: {
        type: 'object',
        properties: {
          address: { type: 'string', example: 'budi.santoso@t-mail.io' },
          expiresAt: { type: 'string', format: 'date-time' },
          messages: { type: 'array', items: { $ref: '#/components/schemas/Message' } },
        },
      },
      Message: {
        type: 'object',
        properties: {
          id: { type: 'integer', format: 'int64' },
          sender: { type: 'string' },
          subject: { type: 'string' },
          body: { type: 'string' },
          received_at: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
}))
