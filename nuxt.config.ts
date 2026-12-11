export default defineNuxtConfig({
  vite: { plugins: [ (await import('@tailwindcss/vite')).default() ] },
  devtools: { enabled: process.env.NUXT_ENV === 'development' },
  css: ['~/assets/main.css'],
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || 'mysql://tmail:tmail@localhost:3306/tmail',
    emailDomains: process.env.EMAIL_DOMAINS || 't-mail.io,tm-box.net,voidmail.cc',
  },
  app: { head: { title: 'T-mail — Email sementara gratis', htmlAttrs: { lang: 'id', class: 'dark' }, meta: [{ name: 'description', content: 'Buat alamat email sementara gratis.' }] } },
})
