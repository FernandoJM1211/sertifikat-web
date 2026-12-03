<script setup lang="ts">
/*
  Musik latar (opsional).

  - Mati secara bawaan; baru diputar saat pengunjung menekan tombol 🎵.
  - File baru diunduh saat tombol pertama kali ditekan (tidak membebani
    pengunjung yang tidak memutar musik).
  - Tetap berlanjut saat pindah halaman (navigasi tanpa muat ulang).
  - Dijeda saat tab tidak sedang dibuka, lalu lanjut lagi saat kembali.
  - Tidak diingat setelah halaman dimuat ulang: browser melarang suara
    diputar otomatis tanpa klik pengunjung.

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

const tersedia = ref(false);
const nyala = ref(false);

let audio: HTMLAudioElement | null = null;
let fadeFrame = 0;
let dijedaKarenaTersembunyi = false;

function fade(ke: number, selesai?: () => void) {
  cancelAnimationFrame(fadeFrame);
  const a = audio;
  if (!a) return;

  const dari = a.volume;
  const mulai = performance.now();

  const langkah = (t: number) => {
    const p = Math.min((t - mulai) / LAMA_FADE, 1);
    a.volume = dari + (ke - dari) * p;
    if (p < 1) fadeFrame = requestAnimationFrame(langkah);
    else selesai?.();
  };
  fadeFrame = requestAnimationFrame(langkah);
}

async function putar() {
  if (!audio) {
    audio = new Audio(SUMBER);
    audio.loop = true;
    audio.preload = "auto";
  }

  audio.volume = 0;
  try {
    await audio.play();
    fade(VOLUME);
  } catch {
    // Browser menolak memutar (mis. mode hemat daya): kembalikan tombol.
    nyala.value = false;
  }
}

function jeda() {
  fade(0, () => audio?.pause());
}

function toggle() {
  nyala.value = !nyala.value;
  if (nyala.value) putar();
  else jeda();
}

function onVisibilityChange() {
  if (!nyala.value || !audio) return;

  if (document.hidden) {
    dijedaKarenaTersembunyi = true;
    audio.pause();
  } else if (dijedaKarenaTersembunyi) {
    dijedaKarenaTersembunyi = false;
    putar();
  }
}

onMounted(() => {
  tersedia.value = dalamPeriodeEfek(PERIODE_AKTIF);
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(fadeFrame);
  audio?.pause();
  audio = null;
  document.removeEventListener("visibilitychange", onVisibilityChange);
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
