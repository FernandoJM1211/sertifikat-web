<script setup lang="ts">
/*
  Efek kembang api Tahun Baru.

  Tampil jika SEMUA syarat terpenuhi:
  - Tanggal hari ini (WIB) masuk PERIODE_AKTIF di bawah.
  - Pengunjung tidak mengaktifkan "kurangi animasi" di perangkatnya.
  - Pengunjung tidak mematikannya lewat tombol 🎆 (diingat di browser).

  Uji coba: ?efek=kembang-api memaksa tampil tanpa memeriksa syarat di atas;
  ?efek=off (atau ?efek=salju) menyembunyikannya.

  Digambar di <canvas> di browser pengunjung: tidak menambah beban server,
  tidak menghalangi klik, dan berhenti saat tab tidak sedang dibuka.
*/

/*
  PERIODE TAMPIL (format "BB-TT", bulan-tanggal, WIB). Berlaku setiap tahun.
  - { mulai: "01-01", selesai: "01-31" }  -> seluruh bulan Januari
  - { mulai: "12-31", selesai: "01-07" }  -> 31 Desember s.d. 7 Januari
*/
const PERIODE_AKTIF: PeriodeEfek | null = { mulai: "01-01", selesai: "01-31" };

/** Jeda antar-peluncuran (ms) dan jumlah percikan per ledakan. */
const PENGATURAN = {
  layarBesar: { jedaMin: 900, jedaMax: 2200, percikan: 60 },
  layarKecil: { jedaMin: 1600, jedaMax: 3200, percikan: 36 },
};
const BATAS_LAYAR_KECIL = 768;
const STORAGE_KEY = "efek_kembang_api_dimatikan";

/* Warna cukup pekat agar terlihat di latar biru muda dan kartu putih. */
const WARNA = [
  "#f59e0b", // emas
  "#ef4444", // merah
  "#ec4899", // merah muda
  "#8b5cf6", // ungu
  "#2563eb", // biru
  "#10b981", // hijau
];

const GRAVITASI_ROKET = 0.15;
const GRAVITASI_PERCIKAN = 0.05;
const GESEKAN = 0.975;

interface Roket {
  x: number;
  y: number;
  vy: number;
  warna: string;
}

interface Percikan {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  pudar: number;
  ukuran: number;
  warna: string;
}

const aktif = ref(false);
const nyala = ref(true);
const kanvas = ref<HTMLCanvasElement | null>(null);

let ctx: CanvasRenderingContext2D | null = null;
let lebar = 0;
let tinggi = 0;
let pengaturan = PENGATURAN.layarBesar;
let roket: Roket[] = [];
let percikan: Percikan[] = [];
let frame = 0;
let waktuTerakhir = 0;
let peluncuranBerikut = 0;
let kanvasBersih = true;

const acak = (min: number, max: number) => min + Math.random() * (max - min);
const pilih = <T,>(daftar: T[]) => daftar[Math.floor(Math.random() * daftar.length)]!;

function ukurUlang() {
  const el = kanvas.value;
  if (!el) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  lebar = window.innerWidth;
  tinggi = window.innerHeight;
  el.width = Math.round(lebar * dpr);
  el.height = Math.round(tinggi * dpr);
  ctx = el.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

  pengaturan =
    lebar < BATAS_LAYAR_KECIL ? PENGATURAN.layarKecil : PENGATURAN.layarBesar;
}

function luncurkan() {
  const targetY = tinggi * acak(0.12, 0.4);
  // Kecepatan awal dihitung agar roket berhenti naik tepat di targetY.
  const vy = -Math.sqrt(2 * GRAVITASI_ROKET * (tinggi - targetY));
  roket.push({ x: lebar * acak(0.1, 0.9), y: tinggi, vy, warna: pilih(WARNA) });
}

function ledakkan(r: Roket) {
  const skala = Math.min(Math.max(Math.min(lebar, tinggi) / 800, 0.6), 1);
  const cincin = Math.random() < 0.3; // sebagian berbentuk cincin rapi
  const warnaKedua = Math.random() < 0.4 ? pilih(WARNA) : r.warna;
  const n = pengaturan.percikan;

  for (let i = 0; i < n; i++) {
    const sudut = (Math.PI * 2 * i) / n + acak(-0.05, 0.05);
    const laju = (cincin ? 4 : acak(1, 5)) * skala;
    percikan.push({
      x: r.x,
      y: r.y,
      vx: Math.cos(sudut) * laju,
      vy: Math.sin(sudut) * laju,
      alpha: 1,
      pudar: acak(0.012, 0.022),
      ukuran: acak(1.6, 2.6),
      warna: i % 2 ? warnaKedua : r.warna,
    });
  }
}

function gambar(waktu: number) {
  frame = requestAnimationFrame(gambar);
  if (!ctx) return;

  // dt dinormalisasi ke 60 fps; dibatasi agar tidak "melompat" setelah jeda.
  const dt = Math.min((waktu - waktuTerakhir) / 16.67 || 1, 3);
  waktuTerakhir = waktu;

  if (waktu >= peluncuranBerikut) {
    luncurkan();
    peluncuranBerikut = waktu + acak(pengaturan.jedaMin, pengaturan.jedaMax);
  }

  // Pudarkan gambar sebelumnya sedikit demi sedikit -> jejak ekor.
  ctx.globalCompositeOperation = "destination-out";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.fillRect(0, 0, lebar, tinggi);
  ctx.globalCompositeOperation = "source-over";

  roket = roket.filter((r) => {
    r.vy += GRAVITASI_ROKET * dt;
    r.y += r.vy * dt;

    if (r.vy >= 0) {
      ledakkan(r);
      return false;
    }

    ctx!.globalAlpha = 0.9;
    ctx!.fillStyle = r.warna;
    ctx!.beginPath();
    ctx!.arc(r.x, r.y, 2, 0, Math.PI * 2);
    ctx!.fill();
    return true;
  });

  const gesekan = Math.pow(GESEKAN, dt);
  percikan = percikan.filter((p) => {
    p.vx *= gesekan;
    p.vy = p.vy * gesekan + GRAVITASI_PERCIKAN * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha -= p.pudar * dt;
    if (p.alpha <= 0) return false;

    ctx!.globalAlpha = p.alpha;
    ctx!.fillStyle = p.warna;
    ctx!.beginPath();
    ctx!.arc(p.x, p.y, p.ukuran, 0, Math.PI * 2);
    ctx!.fill();
    return true;
  });

  // Hapus sisa jejak samar saat langit sedang kosong.
  const kosong = roket.length === 0 && percikan.length === 0;
  if (kosong && !kanvasBersih) ctx.clearRect(0, 0, lebar, tinggi);
  kanvasBersih = kosong;
}

function mulai() {
  if (frame || !nyala.value || document.hidden) return;
  ukurUlang();
  waktuTerakhir = performance.now();
  peluncuranBerikut = waktuTerakhir + 300;
  frame = requestAnimationFrame(gambar);
}

function berhenti() {
  cancelAnimationFrame(frame);
  frame = 0;
  roket = [];
  percikan = [];
  ctx?.clearRect(0, 0, lebar, tinggi);
}

function toggle() {
  nyala.value = !nyala.value;
  simpanPilihanEfek(STORAGE_KEY, nyala.value);
}

// Animasi dihentikan saat tab tidak sedang dibuka agar hemat baterai/CPU.
function onVisibilityChange() {
  if (document.hidden) berhenti();
  else mulai();
}

watch(nyala, async (v) => {
  if (!v) return berhenti();
  await nextTick(); // tunggu <canvas> dirender ulang
  mulai();
});

onMounted(async () => {
  const paksa = paramEfek();

  if (paksa === "kembang-api") {
    aktif.value = true;
    nyala.value = true;
  } else {
    aktif.value =
      !paksa && dalamPeriodeEfek(PERIODE_AKTIF) && !kurangiAnimasi();
    if (!aktif.value) return;
    nyala.value = !efekDimatikan(STORAGE_KEY);
  }

  await nextTick();
  mulai();
  window.addEventListener("resize", ukurUlang);
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  berhenti();
  window.removeEventListener("resize", ukurUlang);
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <template v-if="aktif">
    <canvas
      v-if="nyala"
      ref="kanvas"
      class="kembang-api"
      aria-hidden="true"
    />

    <TombolEfek
      ikon="🎆"
      nama="kembang api"
      :nyala="nyala"
      @toggle="toggle"
    />
  </template>
</template>

<style scoped>
.kembang-api {
  position: fixed;
  inset: 0;
  z-index: 9000; /* di bawah popup SKM (9999) */
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0.9;
}
</style>
