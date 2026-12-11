<script setup lang="ts">
type Message = { id: number, sender: string, subject: string, body: string, received_at: string }
const address = ref('')
const expires = ref(Date.now() + 3600_000)
const messages = ref<Message[]>([])
const selected = ref<Message | null>(null)
const customName = ref('')
const domain = ref('')
const domains = ref<string[]>([])
const notice = ref('')
const busy = ref(false)
const syncing = ref(false)
const loadingInbox = ref(true)
const remaining = ref(3600)
const now = ref(Date.now())
let ticker: ReturnType<typeof setInterval> | undefined
async function openMailbox(name?: string) {
  busy.value = true
  loadingInbox.value = true
  const raw = name?.trim().toLowerCase()
  const [requestedName, requestedDomain, extra] = raw?.includes('@') ? raw.split('@') : [raw, domain.value, undefined]
  if (raw?.includes('@') && (!requestedName || !requestedDomain || extra || !domains.value.includes(requestedDomain))) {
    notice.value = 'Alamat atau domain tidak valid.'
    busy.value = false
    loadingInbox.value = false
    return
  }
  if (requestedDomain) domain.value = requestedDomain
  address.value = ''
  messages.value = []
  selected.value = null
  remaining.value = 3600
  expires.value = Date.now() + 3600_000
  try {
    const data = await $fetch<{address:string,expiresAt:string,messages:Message[]}>('/api/mailbox', { method: 'POST', body: { name: requestedName, domain: requestedDomain || domain.value } })
    address.value = data.address; expires.value = Date.parse(data.expiresAt); remaining.value = Math.max(0, Math.ceil((expires.value - Date.now()) / 1000))
    const inbox = await $fetch<{expiresAt:string,messages:Message[]}>('/api/mailbox', { query: { address: data.address } })
    messages.value = inbox.messages; selected.value = inbox.messages[0] || null
    expires.value = Date.parse(inbox.expiresAt); remaining.value = Math.max(0, Math.ceil((expires.value - Date.now()) / 1000))
    localStorage.setItem('tmail-address', data.address)
    notice.value = requestedName ? 'Inbox dibuka' : 'Alamat baru dibuat'
  } catch (error: any) {
    notice.value = error.data?.statusMessage || 'Tidak dapat membuka inbox.'
    if (requestedName) { address.value = `${requestedName}@${domain.value}`; messages.value = []; selected.value = null }
  }
  finally { busy.value = false; loadingInbox.value = false }
}
async function restoreMailbox(saved: string) {
  syncing.value = true
  loadingInbox.value = true
  const [savedName, savedDomain, extra] = saved.split('@')
  if (!savedName || !savedDomain || extra || !domains.value.includes(savedDomain) || !/^[a-z0-9._-]{1,64}$/.test(savedName)) {
    localStorage.removeItem('tmail-address')
    await openMailbox()
    syncing.value = false
    loadingInbox.value = false
    return
  }
  domain.value = savedDomain
  address.value = saved
  try {
    const data = await $fetch<{expiresAt:string,messages:Message[]}>('/api/mailbox', { query: { address: saved } })
    expires.value = Date.parse(data.expiresAt)
    remaining.value = Math.max(0, Math.ceil((expires.value - Date.now()) / 1000))
    messages.value = data.messages
    selected.value = data.messages[0] || null
    notice.value = 'Inbox dipulihkan'
  } catch (error: any) {
    if (error.statusCode === 404 || error.status === 404) {
      localStorage.removeItem('tmail-address')
      address.value = ''
      await openMailbox()
    } else notice.value = error.data?.statusMessage || 'Gagal memulihkan inbox.'
  } finally { syncing.value = false; loadingInbox.value = false }
}
async function syncInbox() {
  if (!address.value || syncing.value) return
  syncing.value = true
  loadingInbox.value = true
  try {
    const data = await $fetch<{expiresAt:string,messages:Message[]}>('/api/mailbox', { query: { address: address.value } })
    messages.value = data.messages
    selected.value = selected.value ? data.messages.find(m => m.id === selected.value?.id) || data.messages[0] || null : data.messages[0] || null
    expires.value = Date.parse(data.expiresAt)
    notice.value = 'Inbox diperbarui'
  } catch (error: any) { notice.value = error.data?.statusMessage || 'Gagal memuat inbox.' }
  finally { syncing.value = false; loadingInbox.value = false }
}
async function copyAddress() { if (address.value) { try { await navigator.clipboard.writeText(address.value); notice.value = 'Alamat disalin' } catch { notice.value = 'Gagal menyalin alamat' } } }
const timer = computed(() => `${String(Math.floor(remaining.value / 60)).padStart(2,'0')}:${String(remaining.value % 60).padStart(2,'0')}`)
const percent = computed(() => Math.max(0, Math.min(100, Math.round(remaining.value / 36))))
const relative = (date: string) => { const m = Math.max(0, Math.floor((now.value - Date.parse(date)) / 60000)); return m < 1 ? 'baru saja' : `${m}m lalu` }
const fullDate = (date: string) => new Date(date).toLocaleString('id-ID')
onMounted(async () => {
  domains.value = await $fetch<string[]>('/api/domains').catch(() => ['t-mail.io', 'tm-box.net', 'voidmail.cc'])
  domain.value = domains.value[0] || ''
  const saved = localStorage.getItem('tmail-address') || ''
  if (saved) await restoreMailbox(saved)
  else await openMailbox()
  ticker = setInterval(() => { now.value = Date.now(); remaining.value = Math.max(0, Math.ceil((expires.value - now.value) / 1000)) }, 1000)
})
onBeforeUnmount(() => clearInterval(ticker))
</script>

<template>
  <div class="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
    <header class="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div class="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div class="flex items-center gap-4"><span class="material-symbols-outlined flex h-9 w-9 items-center justify-center rounded bg-dark-primary-container text-dark-on-primary-container">mail</span><div><div class="font-headline text-xl font-semibold tracking-tight">T-mail</div><div class="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Kotak masuk sementara anonim</div></div></div><nav aria-label="Navigasi utama"><NuxtLink to="/api-docs" class="inline-flex min-h-10 items-center gap-2 rounded border border-light-outline-variant dark:border-dark-outline-variant px-4 text-sm font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"><span class="material-symbols-outlined text-lg">code</span>API Docs</NuxtLink></nav>
        <div class="flex min-w-[180px] flex-col gap-1" aria-label="Masa berlaku email"><div class="flex justify-between text-xs"><span class="text-light-on-surface-variant dark:text-dark-on-surface-variant">Sesi</span><span class="font-mono tabular-nums">{{ timer }} tersisa</span></div><div role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" class="h-1.5 overflow-hidden rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest"><div class="h-full rounded-full bg-dark-primary-container transition-all" :style="{width: `${percent}%`}"></div></div></div>
      </div>
    </header>
    <main class="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-6 py-6">
      <section aria-label="Pengaturan email sementara" class="flex flex-col gap-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6">
        <div class="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
          <div class="flex flex-col gap-1 lg:col-span-7"><div class="flex items-center justify-between gap-2"><label for="active-address" class="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Alamat sementara aktif</label><span class="text-xs text-dark-primary" aria-live="polite">{{ notice }}</span></div><div class="flex flex-wrap items-center gap-2 sm:flex-nowrap"><input id="active-address" readonly :value="address || 'Menyiapkan alamat…'" aria-label="Alamat email sementara aktif" class="min-h-11 min-w-0 flex-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-high dark:bg-dark-surface-container-high px-4 py-2 font-mono text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"><button type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded bg-dark-primary-container px-5 py-2 text-sm font-semibold text-dark-on-primary-container hover:opacity-90" @click="copyAddress"><span class="material-symbols-outlined text-lg">content_copy</span><span>Salin</span></button><button type="button" :disabled="busy" class="inline-flex min-h-11 items-center justify-center gap-1 rounded border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 text-sm font-semibold hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50" @click="openMailbox()"><span class="material-symbols-outlined text-lg" :class="busy ? 'animate-spin' : ''">refresh</span><span>Baru</span></button><select v-model="domain" aria-label="Domain email" class="min-h-11 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-high dark:bg-dark-surface-container-high px-3 font-mono text-sm"><option v-for="item in domains" :key="item" :value="item">@{{ item }}</option></select></div></div>
          <div class="flex flex-col gap-1 lg:col-span-5"><label for="custom-name" class="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Nama khusus atau inbox yang sudah ada</label><form class="flex items-center gap-2" @submit.prevent="openMailbox(customName)"><input id="custom-name" v-model="customName" maxlength="64" placeholder="nama atau nama@domain" aria-label="Nama email khusus atau alamat lengkap" class="min-h-11 min-w-0 flex-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-high dark:bg-dark-surface-container-high px-4 py-2 font-mono text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary"><button type="submit" :disabled="busy || !customName.trim()" class="inline-flex min-h-11 items-center justify-center gap-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container px-4 text-sm font-semibold disabled:opacity-50"><span class="material-symbols-outlined text-lg">login</span><span>Buka</span></button></form></div>
        </div>
      </section>
      <section aria-label="Kotak masuk" class="grid flex-1 grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div class="flex min-h-[480px] flex-col overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low lg:col-span-5"><header class="flex items-center justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container px-6 py-4"><div class="flex items-center gap-2"><span class="material-symbols-outlined text-dark-primary">inbox</span><h1 class="text-base font-semibold">Kotak Masuk</h1><span class="rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest px-2 py-1 text-xs tabular-nums">{{ loadingInbox ? '…' : `${messages.length} pesan` }}</span></div><button type="button" aria-label="Periksa email baru" :aria-busy="syncing" :disabled="syncing" class="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest disabled:opacity-60" @click="syncInbox"><span class="material-symbols-outlined" :class="syncing ? 'spin-icon' : ''">sync</span></button></header>
          <div class="flex flex-1 flex-col gap-2 p-4" aria-live="polite"><div v-if="loadingInbox" v-for="n in 3" :key="`skeleton-${n}`" class="flex animate-pulse flex-col gap-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container p-4" aria-hidden="true"><div class="flex items-center justify-between gap-3"><div class="h-4 w-2/3 rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div><div class="h-3 w-12 rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div></div><div class="h-3 w-full rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div></div><template v-else><button v-for="message in messages" :key="message.id" type="button" class="flex w-full flex-col gap-1 rounded border p-4 text-left transition" :class="selected?.id===message.id ? 'border-dark-primary bg-light-surface-container-high dark:bg-dark-surface-container-high' : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'" @click="selected=message"><header class="flex items-center justify-between gap-2"><div class="flex min-w-0 items-center gap-2"><span class="h-2 w-2 shrink-0 rounded-full bg-dark-primary-container"></span><h2 class="truncate text-base font-semibold">{{ message.subject || '(Tanpa subjek)' }}</h2></div><span class="shrink-0 text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ relative(message.received_at) }}</span></header><p class="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ message.sender }} · {{ message.body.slice(0,110) }}</p></button><div v-if="!messages.length" class="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant"><span class="material-symbols-outlined text-4xl">mark_email_read</span><p class="text-sm">Belum ada email masuk</p></div></template></div>
        </div>
        <article aria-label="Isi pesan" class="flex min-h-[480px] flex-col overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container lg:col-span-7"><template v-if="loadingInbox"><div class="animate-pulse border-b border-light-outline-variant dark:border-dark-outline-variant p-6"><div class="h-7 w-3/5 rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div><div class="mt-3 h-3 w-2/5 rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div></div><div class="flex-1 space-y-4 p-6" aria-hidden="true"><div class="h-4 w-full animate-pulse rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div><div class="h-4 w-5/6 animate-pulse rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div><div class="h-4 w-2/3 animate-pulse rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest"></div></div></template><template v-else><header class="flex flex-wrap items-start justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant p-6"><div class="flex min-w-0 items-start gap-4"><div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest font-headline text-base text-dark-primary">{{ selected?.sender?.[0]?.toUpperCase() || '—' }}</div><div class="flex min-w-0 flex-col gap-1"><h2 class="break-words font-headline text-2xl font-bold">{{ selected?.subject || 'Belum ada pesan dipilih' }}</h2><span class="break-all text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ selected ? `Dari: ${selected.sender}` : `Inbox: ${address}` }}</span></div></div><span v-if="selected" class="shrink-0 text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">{{ fullDate(selected.received_at) }}</span></header><div class="flex-1 p-6"><p class="max-w-prose whitespace-pre-wrap text-base leading-6">{{ selected?.body || `Email yang dikirim ke ${address || 'alamat sementara ini'} akan muncul di sini.` }}</p></div></template></article>
      </section>
    </main>
  </div>
</template>
