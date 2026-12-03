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

  Musik: "Snow is Coming" oleh geoffharvey (Pixabay Content License,
  bebas dipakai tanpa wajib mencantumkan kredit).
*/

/*
  PERIODE TAMPIL tombol musik (format "BB-TT", WIB). null = selalu tersedia.
  Lagu bertema salju, jadi hanya bulan Desember.
*/
const PERIODE_AKTIF: PeriodeEfek | null = { mulai: "12-01", selesai: "12-31" };

const SUMBER = "/audio/geoffharvey-snow-is-coming-427915.mp3";
const VOLUME = 0.35;
const LAMA_FADE = 800; // ms
const KEY_NYALA = "musik_latar_nyala"; // localStorage: diingat antar-kunjungan
const KEY_POSISI = "musik_latar_posisi"; // sessionStorage: posisi lagu di tab ini

const tersedia = ref(false);
const nyala = ref(false);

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

function toggle() {
  nyala.value = !nyala.value;
  tulis(localStorage, KEY_NYALA, nyala.value ? "1" : null);

  if (nyala.value) putar();
  else {
    tulis(sessionStorage, KEY_POSISI, null);
    jeda();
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

  if (baca(localStorage, KEY_NYALA) === "1") {
    nyala.value = true;
    putar();
  }
});

onBeforeUnmount(() => {
  clearInterval(fadeTimer);
  berhentiMenunggu();
  audio?.pause();
  audio = null;
  document.removeEventListener("visibilitychange", onVisibilityChange);
  window.removeEventListener("pagehide", simpanPosisi);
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
    :tingkat="0"
    @toggle="toggle"
  />
</template>
