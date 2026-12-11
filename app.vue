<script setup lang="ts">
type Message = { id: number, sender: string, subject: string, body: string, received_at: string }
const address = ref('')
const expires = ref(Date.now() + 3600_000)
const messages = ref<Message[]>([])
const selected = ref<Message | null>(null)
const customName = ref('')
const domain = ref('t-mail.io')
const domains = ref(['t-mail.io', 'tm-box.net', 'voidmail.cc'])
const notice = ref('')
const busy = ref(false)
const syncing = ref(false)
const remaining = ref(3600)
const now = ref(Date.now())
let ticker: ReturnType<typeof setInterval> | undefined
async function openMailbox(name?: string) {
  busy.value = true
  try {
    const data = await $fetch<{address:string,expiresAt:string,messages:Message[]}>('/api/mailbox', { method: 'POST', body: { name, domain: domain.value } })
    address.value = data.address; expires.value = Date.parse(data.expiresAt); remaining.value = 3600
    messages.value = data.messages; selected.value = data.messages[0] || null
    localStorage.setItem('tmail-address', data.address)
    notice.value = name ? 'Inbox dibuka' : 'Alamat baru dibuat'
  } catch (error: any) { notice.value = error.data?.statusMessage || 'Tidak dapat membuka inbox.' }
  finally { busy.value = false }
}
async function syncInbox() {
  if (!address.value || syncing.value) return
  syncing.value = true
  try {
    const data = await $fetch<{expiresAt:string,messages:Message[]}>('/api/mailbox', { query: { address: address.value } })
    messages.value = data.messages
    selected.value = selected.value ? data.messages.find(m => m.id === selected.value?.id) || data.messages[0] || null : data.messages[0] || null
    expires.value = Date.parse(data.expiresAt)
  } catch (error: any) { notice.value = error.data?.statusMessage || 'Gagal memuat inbox.' }
  finally { syncing.value = false }
}
async function copyAddress() {
  if (address.value) { try { await navigator.clipboard.writeText(address.value); notice.value = 'Disalin ke clipboard' } catch { notice.value = 'Gagal menyalin alamat' } }
}
const timer = computed(() => `${String(Math.floor(remaining.value / 60)).padStart(2,'0')}:${String(remaining.value % 60).padStart(2,'0')} tersisa`)
const percent = computed(() => Math.max(0, Math.round(remaining.value / 36)))
const relative = (date: string) => { const m = Math.max(0, Math.floor((now.value - Date.parse(date)) / 60000)); return m < 1 ? 'baru saja' : `${m}m lalu` }
onMounted(async () => { domains.value = await $fetch<string[]>('/api/domains').catch(() => domains.value); if (!domains.value.includes(domain.value)) domain.value = domains.value[0] || ''; const saved = localStorage.getItem('tmail-address'); if (saved) { const [name, savedDomain] = saved.split('@'); if (name && domains.value.includes(savedDomain)) { domain.value = savedDomain; await openMailbox(name); if (address.value !== saved) await openMailbox() } else await openMailbox() } else await openMailbox(); ticker = setInterval(() => { now.value = Date.now(); remaining.value = Math.max(0, Math.ceil((expires.value - now.value) / 1000)) }, 1000) })
onBeforeUnmount(() => clearInterval(ticker))
</script>

<template>
  <div class="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
    <header class="w-full max-w-[1200px] mx-auto px-6 py-6"><nav aria-label="Navigasi utama"><a href="#home" class="font-headline text-xl font-semibold tracking-tight">T-mail</a></nav></header>
    <main class="flex flex-col gap-8 w-full max-w-[1200px] mx-auto px-6 py-8">
      <div class="w-full grid grid-cols-1 lg:grid-cols-12 items-start gap-12">
        <section class="lg:col-span-6 flex flex-col gap-8">
          <div class="flex flex-col gap-4"><h1 class="font-display text-[32px] leading-[38px] md:text-[44px] md:leading-[52px] font-bold tracking-tight">Email Sementara Gratis.</h1><p class="text-base leading-6 text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">Terima email secara anonim dengan generator alamat email sementara yang gratis, privat, dan aman.</p></div>
          <ul class="flex flex-wrap items-center gap-6 text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-label="Keunggulan layanan"><li class="inline-flex items-center gap-2"><span class="material-symbols-outlined">hourglass_empty</span><span class="text-sm font-semibold">Berlaku 1 jam</span></li><li class="inline-flex items-center gap-2"><span class="material-symbols-outlined">verified</span><span class="text-sm font-semibold">Gratis</span></li><li class="inline-flex items-center gap-2"><span class="material-symbols-outlined">lock</span><span class="text-sm font-semibold">Aman</span></li></ul>
          <article class="w-full p-6 rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-4">
            <header class="flex items-center justify-between gap-2"><h2 class="text-base font-semibold">Alamat Email Sementara Anda</h2><span class="text-xs text-light-primary dark:text-dark-primary" aria-live="polite">{{ notice }}</span></header>
            <div class="relative flex items-center"><input readonly aria-label="Alamat email sementara" :value="address || 'Menyiapkan alamat…'" class="w-full pl-4 pr-12 py-2 min-h-12 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"><button type="button" aria-label="Salin email sementara" class="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest" @click="copyAddress"><span class="material-symbols-outlined">content_copy</span></button></div>
            <div class="flex flex-col gap-1"><div class="flex items-center justify-between gap-2"><span class="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Masa berlaku alamat</span><span class="font-mono text-xs tabular-nums">{{ timer }}</span></div><div role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" class="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden"><div class="h-full rounded-full bg-light-primary-container dark:bg-dark-primary-container transition-all" :style="{width:`${percent}%`}"></div></div></div>
            <footer class="flex flex-wrap items-center gap-4"><button type="button" class="inline-flex items-center justify-center gap-2 px-6 py-2 min-h-11 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90" @click="copyAddress"><span class="material-symbols-outlined text-lg">content_copy</span><span class="font-semibold text-sm">Salin</span></button><button type="button" :disabled="busy" class="inline-flex items-center justify-center gap-2 px-6 py-2 min-h-11 rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50" @click="openMailbox()"><span class="material-symbols-outlined text-lg">refresh</span><span class="font-semibold text-sm">Buat Baru</span></button></footer>
            <div class="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2"><div class="flex items-center justify-between gap-2"><label for="custom-name" class="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Nama khusus (masukkan kembali untuk membuka inbox)</label><span class="text-xs text-light-primary dark:text-dark-primary" aria-live="polite">{{ notice }}</span></div><form class="flex flex-wrap sm:flex-nowrap items-center gap-2" @submit.prevent="openMailbox(customName)"><div class="flex-1 min-w-0 flex items-center rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant"><input id="custom-name" v-model="customName" maxlength="64" placeholder="nama.anda" aria-label="Nama email khusus" class="w-full min-w-0 px-4 py-2 min-h-10 bg-transparent border-0 font-mono text-[15px] focus:outline-none"><select v-model="domain" aria-label="Domain email" class="px-2 py-2 min-h-10 bg-transparent border-0 border-l border-light-outline-variant dark:border-dark-outline-variant font-mono text-sm"><option v-for="item in domains" :key="item">{{ item }}</option></select></div><button type="submit" :disabled="busy || !customName.trim()" class="inline-flex items-center justify-center gap-1 px-4 py-2 min-h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container disabled:opacity-50"><span class="material-symbols-outlined text-lg">login</span><span class="font-semibold text-sm">Buka</span></button></form></div>
          </article>
        </section>
        <section aria-label="Inbox email sementara" class="lg:col-span-6 flex flex-col"><div class="w-full min-h-[440px] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col overflow-hidden"><header class="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-4"><div class="flex items-center gap-2"><span class="material-symbols-outlined text-dark-primary">inbox</span><h2 class="text-base font-semibold">Inbox</h2><span class="px-2 py-1 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-xs tabular-nums">{{ messages.length }} pesan</span></div><button type="button" aria-label="Periksa email baru" :aria-busy="syncing" :disabled="syncing" class="inline-flex items-center justify-center w-9 h-9 rounded hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest disabled:opacity-60" @click="syncInbox"><span class="material-symbols-outlined" :class="syncing ? 'animate-spin' : ''">sync</span></button></header><div class="flex-1 p-4 flex flex-col gap-2"><button v-for="message in messages" :key="message.id" type="button" class="w-full p-4 rounded-md border text-left flex flex-col gap-1 transition" :class="selected?.id===message.id ? 'border-dark-primary bg-light-surface-container-high dark:bg-dark-surface-container-high' : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'" @click="selected=message"><header class="flex items-center justify-between gap-2"><div class="flex items-center gap-2 min-w-0"><span class="w-2 h-2 rounded-full bg-dark-primary-container shrink-0"></span><h3 class="text-base font-semibold truncate">{{ message.subject }}</h3></div><span class="text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">{{ relative(message.received_at) }}</span></header><p class="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ message.sender }} · {{ message.body.slice(0,110) }}</p></button><div v-if="!messages.length" class="flex-1 flex flex-col items-center justify-center gap-2 py-12 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant"><span class="material-symbols-outlined text-[32px]">mark_email_read</span><p class="text-sm">Menunggu email masuk</p></div></div></div></section>
      </div>
      <section aria-label="Tampilan pesan inbox" class="w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container p-6 flex flex-col gap-4"><header class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant"><div class="flex flex-col gap-1"><span class="text-xs text-dark-primary">{{ selected ? `Dari: ${selected.sender}` : `Inbox: ${address}` }}</span><h3 class="font-headline text-2xl font-bold">{{ selected?.subject || 'Belum ada pesan' }}</h3></div><span v-if="selected" class="text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ new Date(selected.received_at).toLocaleString('id-ID') }}</span></header><p class="text-sm whitespace-pre-wrap">{{ selected?.body || 'Pesan yang masuk ke alamat email ini akan muncul di sini.' }}</p></section>
    </main>
  </div>
</template>
