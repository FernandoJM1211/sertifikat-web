<script setup lang="ts">
/*
  Efek kembang api Tahun Baru.

  Tampil jika SEMUA syarat terpenuhi:
  - Tanggal hari ini (WIB) masuk PERIODE_AKTIF di bawah.
  - Pengunjung tidak mengaktifkan "kurangi animasi" di perangkatnya.
  - Pengunjung tidak mematikannya lewat tombol 🎆 (diingat di browser).

  Uji coba: ?efek=kembang-api memaksa tampil tanpa memeriksa syarat di atas;
  ?efek=off (atau ?efek=salju) menyembunyikannya.

  Digambar di <canvas> yang menempel di bagian atas halaman (ikut tergulir,
  tidak mengikuti layar). Selama efek menyala, halaman memakai tema malam
  (kelas "tema-malam" pada <html>).

  Ringan: tidak menambah beban server, tidak menghalangi klik, dan berhenti
  saat tab tidak dibuka atau area atas halaman sudah tergulir lewat.
*/

/*
  PERIODE TAMPIL (format "BB-TT", bulan-tanggal, WIB). Berlaku setiap tahun.
  - { mulai: "01-01", selesai: "01-31" }  -> seluruh bulan Januari
  - { mulai: "12-31", selesai: "01-07" }  -> 31 Desember s.d. 7 Januari
*/
const PERIODE_AKTIF: PeriodeEfek | null = { mulai: "01-01", selesai: "01-31" };

/** Jeda antar-peluncuran (ms) dan jumlah percikan per ledakan. */
const PENGATURAN = {
  layarBesar: { jedaMin: 1200, jedaMax: 2400, percikan: 90 },
  layarKecil: { jedaMin: 1800, jedaMax: 3200, percikan: 50 },
};
const BATAS_LAYAR_KECIL = 768;
const STORAGE_KEY = "efek_kembang_api_dimatikan";

/*
  Area ledakan (proporsi layar): bagian atas-tengah yang lega.
  Roket meluncur miring dari sisi kiri/kanan menuju area ini.
*/
const AREA_LEDAKAN = { xMin: 0.28, xMax: 0.72, yMin: 0.08, yMax: 0.26 };
const AREA_PELUNCURAN = { yMin: 0.55, yMax: 0.8 };

/* Warna cerah agar menyala di langit tema malam. */
const WARNA = [
  "#ffd166", // emas
  "#ff5d73", // merah
  "#ff7ad9", // merah muda
  "#b388ff", // ungu
  "#5ec8ff", // biru langit
  "#7dffb3", // hijau mint
  "#ffffff", // putih
];
const WARNA_EMAS = ["#ffd166", "#ffb347", "#ffe8a3"];

const GRAVITASI_ROKET = 0.12;

/*
  Jenis ledakan:
  - bunga  : bulat penuh, dua warna
  - cincin : lingkaran rapi
  - willow : emas, menjuntai pelan seperti pohon dedalu
  - kerlip : bulat, berkelip di akhir
*/
type JenisLedakan = "bunga" | "cincin" | "willow" | "kerlip";
const JENIS: JenisLedakan[] = ["bunga", "bunga", "cincin", "willow", "kerlip"];

interface Roket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  warna: string;
}

interface Percikan {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  alpha: number;
  pudar: number;
  gesekan: number;
  gravitasi: number;
  ukuran: number;
  warna: string;
  kerlip: boolean;
}

interface Kilat {
  x: number;
  y: number;
  r: number;
  alpha: number;
  warna: string;
}

const aktif = ref(false);
const nyala = ref(true);
const kanvas = ref<HTMLCanvasElement | null>(null);

let ctx: CanvasRenderingContext2D | null = null;
let lebar = 0;
let tinggi = 0;
let skala = 1;
let pengaturan = PENGATURAN.layarBesar;
let roket: Roket[] = [];
let percikan: Percikan[] = [];
let kilat: Kilat[] = [];
let frame = 0;
let waktuTerakhir = 0;
let peluncuranBerikut = 0;
let kanvasBersih = true;
let terlihat = true;
let pengamat: IntersectionObserver | null = null;

const acak = (min: number, max: number) => min + Math.random() * (max - min);
const pilih = <T,>(daftar: T[]) =>
  daftar[Math.floor(Math.random() * daftar.length)]!;

function ukurUlang() {
  const el = kanvas.value;
  if (!el) return;

  // Di HP, tinggi layar berubah saat address bar muncul/hilang ketika
  // menggulir; kanvas hanya diukur ulang jika lebarnya berubah.
  const lebarBaru = document.documentElement.clientWidth;
  if (ctx && lebarBaru === lebar) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  lebar = lebarBaru;
  tinggi = window.innerHeight;
  el.style.height = `${tinggi}px`;
  el.width = Math.round(lebar * dpr);
  el.height = Math.round(tinggi * dpr);
  ctx = el.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

  skala = Math.min(Math.max(Math.min(lebar, tinggi) / 800, 0.55), 1.1);
  pengaturan =
    lebar < BATAS_LAYAR_KECIL ? PENGATURAN.layarKecil : PENGATURAN.layarBesar;
}

/** Luncurkan satu roket miring dari sisi kiri/kanan ke area atas-tengah. */
function luncurkanDari(kiri: boolean, targetX?: number) {
  const x0 = kiri ? acak(-0.02, 0.08) * lebar : acak(0.92, 1.02) * lebar;
  const y0 = acak(AREA_PELUNCURAN.yMin, AREA_PELUNCURAN.yMax) * tinggi;
  const tx = targetX ?? acak(AREA_LEDAKAN.xMin, AREA_LEDAKAN.xMax) * lebar;
  const ty = acak(AREA_LEDAKAN.yMin, AREA_LEDAKAN.yMax) * tinggi;

  // Lintasan parabola: roket berhenti naik tepat di (tx, ty), lalu meledak.
  const vy = -Math.sqrt(2 * GRAVITASI_ROKET * Math.max(y0 - ty, 40));
  const durasi = -vy / GRAVITASI_ROKET;
  roket.push({ x: x0, y: y0, vx: (tx - x0) / durasi, vy, warna: pilih(WARNA) });
}

function luncurkan() {
  if (Math.random() < 0.25) {
    // Salvo: dua roket dari kiri dan kanan bertemu di tengah.
    const tengah = lebar * acak(0.42, 0.58);
    luncurkanDari(true, tengah - acak(60, 140) * skala);
    luncurkanDari(false, tengah + acak(60, 140) * skala);
  } else {
    luncurkanDari(Math.random() < 0.5);
  }
}

function ledakkan(r: Roket) {
  const jenis = pilih(JENIS);
  const n =
    jenis === "cincin"
      ? Math.round(pengaturan.percikan * 0.7)
      : pengaturan.percikan;
  const warnaKedua = pilih(WARNA);

  kilat.push({ x: r.x, y: r.y, r: 70 * skala, alpha: 0.6, warna: r.warna });

  for (let i = 0; i < n; i++) {
    const sudut = (Math.PI * 2 * i) / n + acak(-0.04, 0.04);
    let laju: number;
    let warna = r.warna;
    let gesekan = 0.965;
    let gravitasi = 0.045;
    let pudar = acak(0.011, 0.018);
    let ukuran = acak(1.6, 2.4);

    switch (jenis) {
      case "cincin":
        laju = acak(5.2, 5.6);
        break;
      case "willow":
        laju = acak(1.5, 4);
        warna = pilih(WARNA_EMAS);
        gesekan = 0.975;
        gravitasi = 0.03;
        pudar = acak(0.006, 0.01);
        ukuran = acak(1.3, 2);
        break;
      default:
        // Akar kuadrat: percikan menyebar merata di dalam lingkaran.
        laju = Math.sqrt(Math.random()) * 5.8 + 0.4;
        if (jenis === "bunga" && i % 2) warna = warnaKedua;
    }

    laju *= skala;
    percikan.push({
      x: r.x,
      y: r.y,
      px: r.x,
      py: r.y,
      vx: Math.cos(sudut) * laju,
      vy: Math.sin(sudut) * laju,
      alpha: 1,
      pudar,
      gesekan,
      gravitasi,
      ukuran,
      warna,
      kerlip: jenis === "kerlip",
    });
  }
}

function gambar(waktu: number) {
  frame = requestAnimationFrame(gambar);
  const c = ctx;
  if (!c) return;

  // dt dinormalisasi ke 60 fps; dibatasi agar tidak "melompat" setelah jeda.
  const dt = Math.min((waktu - waktuTerakhir) / 16.67 || 1, 3);
  waktuTerakhir = waktu;

  if (waktu >= peluncuranBerikut) {
    luncurkan();
    peluncuranBerikut = waktu + acak(pengaturan.jedaMin, pengaturan.jedaMax);
  }

  // Pudarkan gambar sebelumnya sedikit demi sedikit -> jejak ekor.
  c.globalCompositeOperation = "destination-out";
  c.globalAlpha = 1;
  c.fillStyle = "rgba(0, 0, 0, 0.2)";
  c.fillRect(0, 0, lebar, tinggi);
  c.globalCompositeOperation = "source-over";
  c.lineCap = "round";

  // Kilatan cahaya sesaat di titik ledakan.
  kilat = kilat.filter((k) => {
    const g = c.createRadialGradient(k.x, k.y, 0, k.x, k.y, k.r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.3, k.warna);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    c.globalAlpha = k.alpha;
    c.fillStyle = g;
    c.beginPath();
    c.arc(k.x, k.y, k.r, 0, Math.PI * 2);
    c.fill();
    k.alpha -= 0.08 * dt;
    return k.alpha > 0;
  });

  roket = roket.filter((r) => {
    const px = r.x;
    const py = r.y;
    r.vy += GRAVITASI_ROKET * dt;
    r.x += r.vx * dt;
    r.y += r.vy * dt;

    if (r.vy >= 0) {
      ledakkan(r);
      return false;
    }

    c.globalAlpha = 1;
    c.strokeStyle = r.warna;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(r.x, r.y);
    c.stroke();

    // Percik api kecil di belakang roket.
    if (Math.random() < 0.5 * dt) {
      percikan.push({
        x: r.x,
        y: r.y,
        px: r.x,
        py: r.y,
        vx: acak(-0.5, 0.5),
        vy: acak(0, 1),
        alpha: 0.8,
        pudar: 0.05,
        gesekan: 0.95,
        gravitasi: 0.03,
        ukuran: 1.2,
        warna: pilih(WARNA_EMAS),
        kerlip: false,
      });
    }
    return true;
  });

  // Percikan digambar sebagai goresan pendek (posisi lama -> baru).
  percikan = percikan.filter((p) => {
    const gesekan = Math.pow(p.gesekan, dt);
    p.px = p.x;
    p.py = p.y;
    p.vx *= gesekan;
    p.vy = p.vy * gesekan + p.gravitasi * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha -= p.pudar * dt;
    if (p.alpha <= 0) return false;

    // Jenis "kerlip": berkelip acak menjelang padam.
    if (p.kerlip && p.alpha < 0.5 && Math.random() < 0.5) return true;

    c.globalAlpha = Math.min(p.alpha * 1.3, 1);
    c.strokeStyle = p.warna;
    c.lineWidth = p.ukuran;
    c.beginPath();
    c.moveTo(p.px, p.py);
    c.lineTo(p.x + 0.01, p.y);
    c.stroke();
    return true;
  });

  // Hapus sisa jejak samar saat langit sedang kosong.
  const kosong = !roket.length && !percikan.length && !kilat.length;
  if (kosong && !kanvasBersih) c.clearRect(0, 0, lebar, tinggi);
  kanvasBersih = kosong;
}

function mulai() {
  if (frame || !nyala.value || document.hidden || !terlihat) return;
  ukurUlang();
  waktuTerakhir = performance.now();
  peluncuranBerikut = waktuTerakhir + 400;
  frame = requestAnimationFrame(gambar);
}

function berhenti() {
  if (!frame) return;
  cancelAnimationFrame(frame);
  frame = 0;
  roket = [];
  percikan = [];
  kilat = [];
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

/* Berhenti menggambar saat area atas halaman sudah tergulir lewat. */
function amati() {
  pengamat?.disconnect();
  if (!kanvas.value || !("IntersectionObserver" in window)) return;

  pengamat = new IntersectionObserver(([entri]) => {
    terlihat = !!entri?.isIntersecting;
    if (terlihat) mulai();
    else berhenti();
  });
  pengamat.observe(kanvas.value);
}

function aturTema(malam: boolean) {
  document.documentElement.classList.toggle("tema-malam", malam);
}

watch(nyala, async (v) => {
  aturTema(v);
  if (!v) {
    pengamat?.disconnect();
    berhenti();
    ctx = null;
    return;
  }
  await nextTick(); // tunggu <canvas> dirender ulang
  terlihat = true;
  mulai();
  amati();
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

  aturTema(nyala.value);
  await nextTick();
  mulai();
  amati();
  window.addEventListener("resize", ukurUlang);
  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  aturTema(false);
  pengamat?.disconnect();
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
/* Menempel di bagian atas halaman (ikut tergulir), setinggi satu layar. */
.kembang-api {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 9000; /* di bawah popup SKM (9999) */
  width: 100%;
  height: 100vh;
  pointer-events: none;
}
</style>

<style>
/*
  TEMA MALAM — aktif selama efek kembang api menyala.
  Latar ungu gelap di atas, berangsur menjadi biru malam di bawah.
  Kartu tetap putih; hanya teks yang langsung berada di atas latar
  yang dibuat terang agar tetap terbaca.
*/
html.tema-malam,
html.tema-malam body {
  background-color: #0e1836;
}

html.tema-malam body {
  background:
    radial-gradient(1.5px 1.5px at 12% 8%, #ffffffcc 50%, transparent 51%),
    radial-gradient(1px 1px at 22% 22%, #ffffffaa 50%, transparent 51%),
    radial-gradient(1.5px 1.5px at 38% 5%, #ffffffbb 50%, transparent 51%),
    radial-gradient(1px 1px at 57% 15%, #ffffff99 50%, transparent 51%),
    radial-gradient(1.5px 1.5px at 68% 4%, #ffffffcc 50%, transparent 51%),
    radial-gradient(1px 1px at 79% 19%, #ffffffaa 50%, transparent 51%),
    radial-gradient(1.5px 1.5px at 91% 9%, #ffffffbb 50%, transparent 51%),
    radial-gradient(1px 1px at 5% 30%, #ffffff88 50%, transparent 51%),
    radial-gradient(1px 1px at 95% 32%, #ffffff88 50%, transparent 51%),
    linear-gradient(180deg, #2a1650 0px, #1d1b4f 420px, #13204a 900px, #0e1836 100%);
  background-repeat: no-repeat;
  background-size: 100% 100vh, 100% 100vh, 100% 100vh, 100% 100vh, 100% 100vh,
    100% 100vh, 100% 100vh, 100% 100vh, 100% 100vh, 100% 100%;
}

html.tema-malam .page-header {
  background: transparent;
}

html.tema-malam .header-title h1,
html.tema-malam .section-header h2 {
  color: #ffffff;
}

html.tema-malam .header-title p,
html.tema-malam .section-header p,
html.tema-malam .kegiatan-search-empty {
  color: #c7d2fe;
}
</style>
