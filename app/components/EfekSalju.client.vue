<script setup lang="ts">
import "~/assets/css/tema-salju.css";
/*
  Efek salju musiman.

  Tampil jika SEMUA syarat terpenuhi:
  - Tanggal hari ini (WIB) masuk PERIODE_AKTIF di bawah.
  - Pengunjung tidak mengaktifkan "kurangi animasi" di perangkatnya.
  - Pengunjung tidak mematikannya lewat tombol ❄️ (diingat di browser).

  Tampil di semua perangkat. Di layar kecil (HP) jumlah butiran dikurangi
  agar tetap ringan.

  Uji coba: ?efek=salju memaksa salju tampil tanpa memeriksa syarat di atas;
  ?efek=off (atau ?efek=kembang-api) menyembunyikannya.

  Selama salju menyala, halaman memakai tema salju (kelas "tema-salju" pada
  <html>, gaya di assets/css/tema-salju.css): pendar es di heading dan
  salju menumpuk di tepi atas kartu.

  Langit di bagian atas halaman berganti mengikuti jam di perangkat
  pengunjung: pagi (05–10), siang (10–15), sore (15–18), malam (18–05),
  dengan pergantian memudar pelan. Waktu dicek ulang tiap menit.
  Uji coba: ?waktu=pagi|siang|sore|malam, ?waktu=demo (keempatnya berputar
  dalam 1 menit), ?waktu=normal (kembali mengikuti jam).

  Efek murni CSS di browser pengunjung: tidak menambah beban server,
  dan butiran salju tidak menghalangi klik ("tembus klik").
*/

/*
  PERIODE TAMPIL (format "BB-TT", bulan-tanggal, WIB). Berlaku setiap tahun.
  - null                                  -> selalu tampil
  - { mulai: "12-01", selesai: "12-31" }  -> hanya bulan Desember
  - { mulai: "12-15", selesai: "01-06" }  -> 15 Desember s.d. 6 Januari
  Januari dipakai efek kembang api (EfekKembangApi.client.vue).
*/
const PERIODE_AKTIF: PeriodeEfek | null = { mulai: "12-01", selesai: "12-31" };

/** Jumlah butiran per jenis; di layar kecil dikurangi agar tetap ringan. */
const JUMLAH_BUTIR = {
  layarBesar: { titik: 20, kristal: 8 },
  layarKecil: { titik: 10, kristal: 4 },
};
const BATAS_LAYAR_KECIL = 768;
const STORAGE_KEY = "efek_salju_dimatikan";
const CEK_WAKTU_TIAP = 60_000; // ms
const DEMO_TIAP_WAKTU = 15_000; // ms -> 4 waktu dalam 1 menit

interface Butir {
  bentuk: "titik" | "kristal";
  style: Record<string, string | number>;
}

const aktif = ref(false);
const nyala = ref(true);
const jeda = ref(false);
const butir = ref<Butir[]>([]);
const waktu = ref<WaktuLangit>("siang");

let berhentiPantau: (() => void) | null = null;
let timerWaktu: ReturnType<typeof setInterval> | undefined;

const acak = (min: number, max: number) => min + Math.random() * (max - min);

function buatButir(jumlah: { titik: number; kristal: number }): Butir[] {
  return Array.from({ length: jumlah.titik + jumlah.kristal }, (_, i) => {
    const durasi = acak(10, 20);
    const kristal = i >= jumlah.titik;

    const style: Butir["style"] = {
      left: `${acak(0, 100)}%`,
      opacity: acak(0.65, 1),
      animationDuration: `${durasi}s`,
      // Delay negatif: salju sudah tersebar sejak awal, tidak turun bersamaan.
      animationDelay: `${-acak(0, durasi)}s`,
      "--goyang": `${acak(-60, 60)}px`,
    };

    if (kristal) {
      style.fontSize = `${acak(12, 20)}px`;
      style["--putar"] = `${acak(180, 360) * (Math.random() < 0.5 ? -1 : 1)}deg`;
    } else {
      const ukuran = `${acak(5, 11)}px`;
      style.width = ukuran;
      style.height = ukuran;
    }

    return { bentuk: kristal ? "kristal" : "titik", style };
  });
}

function toggle() {
  nyala.value = !nyala.value;
  simpanPilihanEfek(STORAGE_KEY, nyala.value);

  // Beri tahu musik latar: mati/nyala ikut salju (lihat MusikLatar.client.vue).
  window.dispatchEvent(new CustomEvent(EVENT_SALJU, { detail: nyala.value }));
}

function aturTema(salju: boolean) {
  const html = document.documentElement;
  html.classList.toggle("tema-salju", salju);
  if (salju) html.dataset.waktu = waktu.value;
  else delete html.dataset.waktu;
}

watch(waktu, (w) => {
  if (aktif.value && nyala.value) document.documentElement.dataset.waktu = w;
});

function mulaiLangit() {
  const uji = paramWaktu();

  if (uji === "demo") {
    let i = 0;
    waktu.value = URUTAN_WAKTU[i]!;
    timerWaktu = setInterval(() => {
      i = (i + 1) % URUTAN_WAKTU.length;
      waktu.value = URUTAN_WAKTU[i]!;
    }, DEMO_TIAP_WAKTU);
  } else if (uji) {
    waktu.value = uji;
  } else {
    waktu.value = waktuSekarang();
    timerWaktu = setInterval(
      () => (waktu.value = waktuSekarang()),
      CEK_WAKTU_TIAP,
    );
  }
}

watch(nyala, (v) => {
  if (aktif.value) aturTema(v);
});

// Animasi dihentikan saat tab tidak sedang dibuka agar hemat baterai/CPU.
function onVisibilityChange() {
  jeda.value = document.hidden;
}

onMounted(() => {
  const paksa = paramEfek();

  aktif.value =
    paksa === "salju" ||
    (!paksa && dalamPeriodeEfek(PERIODE_AKTIF) && !kurangiAnimasi());
  if (!aktif.value) return;

  // Pilihan mati/nyala berlaku di semua halaman (juga saat mode uji coba).
  nyala.value = !efekDimatikan(STORAGE_KEY);
  mulaiLangit();
  aturTema(nyala.value);
  berhentiPantau = pantauPilihanEfek(STORAGE_KEY, (v) => (nyala.value = v));

  const layarKecil = window.innerWidth < BATAS_LAYAR_KECIL;
  butir.value = buatButir(
    layarKecil ? JUMLAH_BUTIR.layarKecil : JUMLAH_BUTIR.layarBesar,
  );

  document.addEventListener("visibilitychange", onVisibilityChange);
});

onBeforeUnmount(() => {
  aturTema(false);
  clearInterval(timerWaktu);
  berhentiPantau?.();
  document.removeEventListener("visibilitychange", onVisibilityChange);
});
</script>

<template>
  <template v-if="aktif">
    <!-- Langit: 4 lapisan, yang sesuai waktu tampil (memudar pelan). -->
    <Teleport v-if="nyala" to="body">
      <div class="langit-salju" aria-hidden="true">
        <div
          v-for="w in URUTAN_WAKTU"
          :key="w"
          class="langit-lapis"
          :class="[`langit-${w}`, { tampil: w === waktu }]"
        />
        <div class="langit-bintang" />
      </div>
    </Teleport>

    <div v-if="nyala" class="salju" :class="{ jeda }" aria-hidden="true">
      <span
        v-for="(b, i) in butir"
        :key="i"
        class="butir"
        :class="b.bentuk"
        :style="b.style"
        >{{ b.bentuk === "kristal" ? "❄︎" : "" }}</span
      >
    </div>

    <TombolEfek ikon="❄️" nama="salju" :nyala="nyala" @toggle="toggle" />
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
  top: -24px;
  animation-name: turun;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

/*
  Warna biru muda (bukan putih polos) agar salju tetap terlihat
  di latar biru muda maupun di atas kartu putih.
*/
.butir.titik {
  border-radius: 50%;
  background: radial-gradient(circle, #ffffff 0%, #e6f0fc 35%, #a8c8f0 100%);
  box-shadow: 0 0 6px rgba(37, 99, 235, 0.35);
}

.butir.kristal {
  line-height: 1;
  /*
    Putih dengan pinggiran biru: terlihat di langit biru (tema salju)
    maupun di atas kartu putih.
  */
  color: #ffffff;
  /* ︎ di teks + properti ini: tampil sebagai simbol, bukan emoji berwarna */
  font-family: "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif;
  font-variant-emoji: text;
  text-shadow:
    0 0 1px rgba(37, 99, 235, 0.9),
    0 0 4px rgba(37, 99, 235, 0.55),
    0 0 8px rgba(255, 255, 255, 0.6);
  animation-name: turun-putar;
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

/* Kristal ❄ berputar pelan sambil turun */
@keyframes turun-putar {
  0% {
    transform: translate3d(0, 0, 0) rotate(0deg);
  }

  50% {
    transform: translate3d(var(--goyang), 52vh, 0)
      rotate(calc(var(--putar) / 2));
  }

  100% {
    transform: translate3d(0, 105vh, 0) rotate(var(--putar));
  }
}
</style>
