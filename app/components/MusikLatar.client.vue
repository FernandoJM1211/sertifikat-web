<script setup lang="ts">
/*
  Musik latar (opsional).

  - Mati secara bawaan; baru diputar saat pengunjung menekan tombol 🎵.
    File baru diunduh saat itu (tidak membebani pengunjung lain).
  - Tetap berlanjut saat pindah halaman (navigasi tanpa muat ulang) dan
    saat pengunjung pindah tab (seperti pemutar musik biasa).
  - Pilihan "nyala" diingat di browser. Pada kunjungan berikutnya musik
    dicoba diputar langsung; jika browser memblokir suara tanpa klik
    (aturan autoplay Chrome/Safari/Edge), musik mulai pada klik/sentuhan
    pertama di halaman.
  - Saat halaman dimuat ulang di tab yang sama, musik melanjutkan dari
    posisi terakhir.
  - Ikut tombol salju: salju dimatikan -> musik ikut berhenti; salju
    dinyalakan lagi -> musik menyala kembali jika sebelumnya menyala.

  Selama musik berbunyi, badge kecil di kiri bawah (ikon equalizer)
  menampilkan judul lagu dan pembuatnya sebagai kredit: tulisan muncul saat
  musik mulai, lalu menutup 0,5 detik kemudian. Hover/sentuh ikonnya untuk
  menampilkan kredit lagi.

  Musik: "Snow is Coming" oleh geoffharvey (Pixabay Content License,
  bebas dipakai tanpa wajib mencantumkan kredit).
*/

/*
  PERIODE TAMPIL tombol musik (format "BB-TT", WIB). null = selalu tersedia.
  Lagu bertema salju, jadi hanya bulan Desember.
*/
const PERIODE_AKTIF: PeriodeEfek | null = { mulai: "12-01", selesai: "12-31" };

const SUMBER = "/audio/geoffharvey-snow-is-coming-427915.mp3";
const KREDIT = { judul: "Snow is Coming", pembuat: "geoffharvey", sumber: "Pixabay" };
const VOLUME = 0.35;
const LAMA_FADE = 800; // ms
const KEY_NYALA = "musik_latar_nyala"; // localStorage: diingat antar-kunjungan
const KEY_POSISI = "musik_latar_posisi"; // sessionStorage: posisi lagu di tab ini
const KEY_MATI_KARENA_SALJU = "musik_latar_mati_karena_salju"; // localStorage

const tersedia = ref(false);
const nyala = ref(false);
/** Musik benar-benar sedang berbunyi (bukan sekadar tombol aktif). */
const berputar = ref(false);

/* ---------- Badge kredit ---------- */

const KREDIT_TUTUP_SETELAH = 500; // ms, sama dengan tombol efek
const kreditTerbuka = ref(false);
let timerKredit: ReturnType<typeof setTimeout> | undefined;
let hoverKredit = false;

function bukaKredit(tutupOtomatis = true) {
  clearTimeout(timerKredit);
  kreditTerbuka.value = true;
  if (tutupOtomatis) tutupKreditNanti();
}

function tutupKreditNanti() {
  clearTimeout(timerKredit);
  timerKredit = setTimeout(
    () => (kreditTerbuka.value = false),
    KREDIT_TUTUP_SETELAH,
  );
}

function onKreditEnter(e: PointerEvent) {
  if (e.pointerType !== "mouse") return;
  hoverKredit = true;
  bukaKredit(false);
}

function onKreditLeave(e: PointerEvent) {
  if (e.pointerType !== "mouse") return;
  hoverKredit = false;
  tutupKreditNanti();
}

function onKreditClick() {
  bukaKredit(!hoverKredit);
}

// Musik mulai berbunyi: tampilkan kredit sebentar (setelah badge muncul).
watch(berputar, (v) => {
  clearTimeout(timerKredit);
  kreditTerbuka.value = false;
  if (v) timerKredit = setTimeout(() => bukaKredit(), 200);
});

let audio: HTMLAudioElement | null = null;
let fadeTimer: ReturnType<typeof setInterval> | undefined;
let menungguInteraksi = false;

/* Timer (bukan requestAnimationFrame) agar tetap berjalan di tab latar. */
function fade(ke: number, selesai?: () => void) {
  clearInterval(fadeTimer);
  const a = audio;
  if (!a) return;

  const dari = a.volume;
  const mulai = performance.now();

  fadeTimer = setInterval(() => {
    const p = Math.min((performance.now() - mulai) / LAMA_FADE, 1);
    a.volume = dari + (ke - dari) * p;
    if (p >= 1) {
      clearInterval(fadeTimer);
      selesai?.();
    }
  }, 30);
}

function siapkanAudio() {
  if (audio) return audio;

  audio = new Audio(SUMBER);
  audio.loop = true;
  audio.preload = "auto";
  audio.addEventListener("playing", () => (berputar.value = true));
  audio.addEventListener("pause", () => (berputar.value = false));

  // Lanjutkan dari posisi terakhir jika halaman dimuat ulang di tab ini.
  const posisi = Number(baca(sessionStorage, KEY_POSISI));
  if (posisi > 0) {
    audio.addEventListener(
      "loadedmetadata",
      () => {
        if (audio && posisi < audio.duration) audio.currentTime = posisi;
      },
      { once: true },
    );
  }
  return audio;
}

async function putar() {
  const a = siapkanAudio();
  a.volume = 0;

  try {
    await a.play();
    berhentiMenunggu();
    if (nyala.value) fade(VOLUME);
    else a.pause(); // sempat dimatikan selama menunggu play()
  } catch (e) {
    if ((e as DOMException)?.name === "NotAllowedError") {
      // Browser memblokir suara sebelum ada klik: mulai pada klik pertama.
      tungguInteraksi();
    } else {
      nyala.value = false;
    }
  }
}

function jeda() {
  berhentiMenunggu();
  fade(0, () => audio?.pause());
}

/* ---------- Mulai pada klik/sentuhan pertama (aturan autoplay) ---------- */

function onInteraksiPertama() {
  // Dipasang di fase bubble: klik pada tombol musik sudah diproses dulu,
  // jadi jika pengunjung justru mematikannya, musik tidak diputar.
  if (nyala.value && audio?.paused !== false) putar();
}

function tungguInteraksi() {
  if (menungguInteraksi) return;
  menungguInteraksi = true;
  window.addEventListener("click", onInteraksiPertama);
  window.addEventListener("keydown", onInteraksiPertama);
  window.addEventListener("touchend", onInteraksiPertama);
}

function berhentiMenunggu() {
  if (!menungguInteraksi) return;
  menungguInteraksi = false;
  window.removeEventListener("click", onInteraksiPertama);
  window.removeEventListener("keydown", onInteraksiPertama);
  window.removeEventListener("touchend", onInteraksiPertama);
}

/* ---------- Penyimpanan ---------- */

function baca(storage: Storage, key: string) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function tulis(storage: Storage, key: string, nilai: string | null) {
  try {
    if (nilai === null) storage.removeItem(key);
    else storage.setItem(key, nilai);
  } catch {
    // Penyimpanan diblokir browser: pilihan hanya berlaku di halaman ini.
  }
}

function simpanPosisi() {
  if (audio && nyala.value) {
    tulis(sessionStorage, KEY_POSISI, String(audio.currentTime));
  }
}

/* ---------- Tombol & siklus hidup ---------- */

function aturNyala(v: boolean) {
  nyala.value = v;
  tulis(localStorage, KEY_NYALA, v ? "1" : null);

  if (v) putar();
  else {
    tulis(sessionStorage, KEY_POSISI, null);
    jeda();
  }
}

/* Ditekan langsung oleh pengunjung: pilihan ini yang berlaku. */
function toggle() {
  tulis(localStorage, KEY_MATI_KARENA_SALJU, null);
  aturNyala(!nyala.value);
}

/* Tombol salju ditekan: musik mati/nyala mengikuti. */
function onSaljuDiubah(e: Event) {
  if (!tersedia.value) return;
  const saljuNyala = (e as CustomEvent<boolean>).detail;

  if (!saljuNyala) {
    if (nyala.value) {
      tulis(localStorage, KEY_MATI_KARENA_SALJU, "1");
      aturNyala(false);
    }
  } else if (baca(localStorage, KEY_MATI_KARENA_SALJU) === "1") {
    tulis(localStorage, KEY_MATI_KARENA_SALJU, null);
    if (!nyala.value) aturNyala(true);
  }
}

/*
  Musik dibiarkan berjalan saat tab ditinggal. Namun di HP sistem kadang
  menjedanya (layar mati / pindah aplikasi): lanjutkan saat kembali.
*/
function onVisibilityChange() {
  if (!document.hidden && nyala.value && audio?.paused) putar();
}

onMounted(() => {
  tersedia.value = dalamPeriodeEfek(PERIODE_AKTIF);
  if (!tersedia.value) return;

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", simpanPosisi);
  window.addEventListener(EVENT_SALJU, onSaljuDiubah);

  if (baca(localStorage, KEY_NYALA) === "1") {
    nyala.value = true;
    putar();
  }
});

onBeforeUnmount(() => {
  clearInterval(fadeTimer);
  clearTimeout(timerKredit);
  berhentiMenunggu();
  audio?.pause();
  audio = null;
  berputar.value = false;
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("pagehide", simpanPosisi);
  window.removeEventListener(EVENT_SALJU, onSaljuDiubah);
});
</script>

<template>
  <TombolEfek
    v-if="tersedia"
    ikon="🎵"
    nama="musik"
    kata-nyala="Putar"
    kata-mati="Hentikan"
    :nyala="nyala"
    :tingkat="1"
    @toggle="toggle"
  />

  <!-- Badge "sedang diputar" + kredit lagu (kiri bawah) -->
  <Teleport to="#kontrol-kiri">
  <Transition name="badge-musik">
    <div
      v-if="berputar"
      class="badge-musik"
      :class="{ terbuka: kreditTerbuka }"
      :aria-label="`Sedang diputar: ${KREDIT.judul} oleh ${KREDIT.pembuat} (${KREDIT.sumber})`"
      role="note"
      @pointerenter="onKreditEnter"
      @pointerleave="onKreditLeave"
      @click="onKreditClick"
    >
      <span class="equalizer" aria-hidden="true">
        <i></i><i></i><i></i>
      </span>
      <span class="teks" aria-hidden="true">
        <strong>{{ KREDIT.judul }}</strong> · {{ KREDIT.pembuat }}
        <span class="sumber">· {{ KREDIT.sumber }}</span>
      </span>
    </div>
  </Transition>
  </Teleport>
</template>

<style scoped>
/* Bentuk & ukuran mengikuti tombol efek (TombolEfek.vue). */
.badge-musik {
  --ukuran: 40px;

  display: flex;
  align-items: center;
  height: var(--ukuran);
  max-width: calc(100vw - 140px);
  overflow: hidden;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  color: #0b2e6f;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #dbe6f5;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  cursor: default;
  pointer-events: auto;
}

/* Ikon equalizer bergerak = penanda musik sedang berbunyi */
.equalizer {
  display: flex;
  flex: none;
  gap: 2px;
  align-items: flex-end;
  justify-content: center;
  width: calc(var(--ukuran) - 2px);
  height: 14px;
}

.equalizer i {
  width: 3px;
  height: 100%;
  background: #2563eb;
  border-radius: 2px;
  transform-origin: bottom;
  animation: equalizer 0.9s ease-in-out infinite;
}

.equalizer i:nth-child(2) {
  animation-delay: -0.3s;
}

.equalizer i:nth-child(3) {
  animation-delay: -0.6s;
}

@keyframes equalizer {
  0%,
  100% {
    transform: scaleY(0.3);
  }
  50% {
    transform: scaleY(1);
  }
}

/* Tulisan tersembunyi; melebar seperti tombol efek saat .terbuka */
.teks {
  max-width: 0;
  padding-right: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0;
  transition:
    max-width 0.3s ease,
    padding 0.3s ease,
    opacity 0.2s ease;
}

.badge-musik.terbuka .teks {
  max-width: 320px;
  padding-right: 14px;
  opacity: 1;
}

.sumber {
  color: #64748b;
}

/* Muncul/hilang: memudar sambil sedikit naik */
.badge-musik-enter-active,
.badge-musik-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}

.badge-musik-enter-from,
.badge-musik-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 768px) {
  .badge-musik {
    --ukuran: 36px;

    max-width: calc(100vw - 120px);
    font-size: 12px;
  }

  .sumber {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .equalizer i {
    animation: none;
  }
}
</style>
