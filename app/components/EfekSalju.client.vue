<script setup lang="ts">
/*
  Efek salju musiman.

  Tampil jika SEMUA syarat terpenuhi:
  - Tanggal hari ini (WIB) masuk PERIODE_AKTIF di bawah.
  - Perangkat desktop/laptop: layar >= 1024px dengan mouse/touchpad.
  - Pengunjung tidak mengaktifkan "kurangi animasi" di perangkatnya.
  - Pengunjung tidak mematikannya lewat tombol (diingat di browser).

  Uji coba: ?efek=salju memaksa salju tampil tanpa memeriksa syarat di atas;
  ?efek=off menyembunyikannya.

  Efek murni CSS di browser pengunjung: tidak menambah beban server,
  dan butiran salju tidak menghalangi klik ("tembus klik").
*/

/*
  PERIODE TAMPIL (format "BB-TT", bulan-tanggal, WIB). Berlaku setiap tahun.
  - null                                  -> selalu tampil
  - { mulai: "12-01", selesai: "12-31" }  -> hanya bulan Desember
  - { mulai: "12-15", selesai: "01-06" }  -> 15 Desember s.d. 6 Januari
*/
const PERIODE_AKTIF: { mulai: string; selesai: string } | null = null;

const JUMLAH_BUTIR = 30;
const STORAGE_KEY = "efek_salju_dimatikan";
const WIB_OFFSET = 7 * 60 * 60 * 1000;

const aktif = ref(false);
const nyala = ref(true);
const jeda = ref(false);

const acak = (min: number, max: number) => min + Math.random() * (max - min);

const butir = Array.from({ length: JUMLAH_BUTIR }, () => {
  const durasi = acak(10, 20);

  return {
    left: `${acak(0, 100)}%`,
    width: `${acak(4, 9)}px`,
    height: "",
    opacity: acak(0.55, 0.95),
    animationDuration: `${durasi}s`,
    // Delay negatif: salju sudah tersebar sejak awal, tidak turun bersamaan.
    animationDelay: `${-acak(0, durasi)}s`,
    "--goyang": `${acak(-60, 60)}px`,
  };
}).map((b) => ({ ...b, height: b.width }));

function dalamPeriode() {
  if (!PERIODE_AKTIF) return true;

  const wib = new Date(Date.now() + WIB_OFFSET);
  const bb = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const tt = String(wib.getUTCDate()).padStart(2, "0");
  const hariIni = `${bb}-${tt}`;
  const { mulai, selesai } = PERIODE_AKTIF;

  // Periode yang melewati pergantian tahun, mis. 12-15 s.d. 01-06
  return mulai <= selesai
    ? hariIni >= mulai && hariIni <= selesai
    : hariIni >= mulai || hariIni <= selesai;
}

function perangkatDesktop() {
  return window.matchMedia(
    "(min-width: 1024px) and (hover: hover) and (pointer: fine)",
  ).matches;
}

function kurangiAnimasi() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function toggle() {
  nyala.value = !nyala.value;

  try {
    if (nyala.value) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Penyimpanan diblokir browser: pilihan hanya berlaku di halaman ini.
  }
}

// Animasi dihentikan saat tab tidak sedang dibuka agar hemat baterai/CPU.
function onVisibilityChange() {
  jeda.value = document.hidden;
}

onMounted(() => {
  const paksa = new URLSearchParams(window.location.search).get("efek");

  if (paksa === "salju") {
    aktif.value = true;
    nyala.value = true;
  } else {
    aktif.value =
      paksa !== "off" && dalamPeriode() && perangkatDesktop() && !kurangiAnimasi();
    if (!aktif.value) return;

    try {
      nyala.value = localStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      nyala.value = true;
    }
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <template v-if="aktif">
    <div v-if="nyala" class="salju" :class="{ jeda }" aria-hidden="true">
      <span v-for="(b, i) in butir" :key="i" class="butir" :style="b"></span>
    </div>

    <button
      type="button"
      class="salju-toggle"
      :aria-pressed="nyala"
      @click="toggle"
    >
      ❄️ {{ nyala ? "Matikan salju" : "Nyalakan salju" }}
    </button>
  </template>
</template>

<style scoped>
.salju {
  position: fixed;
  inset: 0;
  z-index: 9000; /* di bawah popup SKM (9999) */
  overflow: hidden;
  pointer-events: none;
}

.butir {
  position: absolute;
  top: -12px;
  border-radius: 50%;
  /* Putih dengan tepi biru muda agar tetap terlihat di latar terang */
  background: radial-gradient(circle, #ffffff 0%, #ffffff 45%, #cfe0fa 100%);
  box-shadow: 0 0 6px rgba(13, 110, 253, 0.25);
  animation-name: turun;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.salju.jeda .butir {
  animation-play-state: paused;
}

@keyframes turun {
  0% {
    transform: translate3d(0, 0, 0);
  }

  50% {
    transform: translate3d(var(--goyang), 52vh, 0);
  }

  100% {
    transform: translate3d(0, 105vh, 0);
  }
}

.salju-toggle {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9001;
  padding: 8px 14px;
  font-family: inherit;
  font-size: 13px;
  color: #0b2e6f;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #dbe6f5;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  transition: background 0.2s;
}

.salju-toggle:hover {
  background: #ffffff;
}

.salju-toggle:focus-visible {
  outline: 2px solid #0d6efd;
  outline-offset: 2px;
}
</style>
