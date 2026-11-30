<script setup lang="ts">
/*
  Efek salju musiman.

  Tampil jika SEMUA syarat terpenuhi:
  - Tanggal hari ini (WIB) masuk PERIODE_AKTIF di bawah.
  - Pengunjung tidak mengaktifkan "kurangi animasi" di perangkatnya.
  - Pengunjung tidak mematikannya lewat tombol ❄️ (diingat di browser).

  Tampil di semua perangkat. Di layar kecil (HP) jumlah butiran dikurangi
  agar tetap ringan.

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

const JUMLAH_BUTIR = { layarBesar: 30, layarKecil: 15 };
const BATAS_LAYAR_KECIL = 768;
const STORAGE_KEY = "efek_salju_dimatikan";
const WIB_OFFSET = 7 * 60 * 60 * 1000;

interface Butir {
  left: string;
  width: string;
  height: string;
  opacity: number;
  animationDuration: string;
  animationDelay: string;
  "--goyang": string;
}

const aktif = ref(false);
const nyala = ref(true);
const jeda = ref(false);
const butir = ref<Butir[]>([]);

const acak = (min: number, max: number) => min + Math.random() * (max - min);

function buatButir(jumlah: number): Butir[] {
  return Array.from({ length: jumlah }, () => {
    const durasi = acak(10, 20);
    const ukuran = `${acak(4, 9)}px`;

    return {
      left: `${acak(0, 100)}%`,
      width: ukuran,
      height: ukuran,
      opacity: acak(0.55, 0.95),
      animationDuration: `${durasi}s`,
      // Delay negatif: salju sudah tersebar sejak awal, tidak turun bersamaan.
      animationDelay: `${-acak(0, durasi)}s`,
      "--goyang": `${acak(-60, 60)}px`,
    };
  });
}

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
    aktif.value = paksa !== "off" && dalamPeriode() && !kurangiAnimasi();
    if (!aktif.value) return;

    try {
      nyala.value = localStorage.getItem(STORAGE_KEY) !== "1";
    } catch {
      nyala.value = true;
    }
  }

  const layarKecil = window.innerWidth < BATAS_LAYAR_KECIL;
  butir.value = buatButir(
    layarKecil ? JUMLAH_BUTIR.layarKecil : JUMLAH_BUTIR.layarBesar,
  );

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
      :class="{ mati: !nyala }"
      :aria-pressed="nyala"
      :aria-label="nyala ? 'Matikan efek salju' : 'Nyalakan efek salju'"
      :title="nyala ? 'Matikan efek salju' : 'Nyalakan efek salju'"
      @click="toggle"
    >
      <span class="ikon" aria-hidden="true">❄️</span>
      <!-- Tulisan hanya tampil di layar lebar; di layar kecil cukup ikon -->
      <span class="teks" aria-hidden="true">
        {{ nyala ? "Matikan salju" : "Nyalakan salju" }}
      </span>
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

/*
  Tombol efek salju.
  - Layar lebar: ikon + tulisan (bentuk pil).
  - Layar kecil (<= 768px): ikon saja (bentuk bulat).
  Saat nonaktif, ikon menjadi abu-abu pudar dan tulisan ikut abu-abu.
*/
.salju-toggle {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9001;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  font-family: inherit;
  font-size: 13px;
  line-height: 1;
  color: #0b2e6f;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #dbe6f5;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s,
    transform 0.2s;
}

.salju-toggle .ikon {
  font-size: 15px;
  transition:
    filter 0.2s,
    opacity 0.2s;
}

.salju-toggle:hover {
  background: #ffffff;
  transform: scale(1.04);
}

.salju-toggle.mati {
  color: #8a94a6;
}

.salju-toggle.mati .ikon {
  filter: grayscale(1);
  opacity: 0.55;
}

.salju-toggle:focus-visible {
  outline: 2px solid #0d6efd;
  outline-offset: 2px;
}

@media (max-width: 768px) {
  .salju-toggle {
    right: 12px;
    bottom: 12px;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
  }

  .salju-toggle .ikon {
    font-size: 16px;
  }

  .salju-toggle .teks {
    display: none;
  }
}
</style>
