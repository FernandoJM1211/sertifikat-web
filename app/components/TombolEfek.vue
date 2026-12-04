<script setup lang="ts">
/*
  Tombol nyala/mati efek musiman & musik.

  - Berupa ikon bulat, berjajar horizontal di pojok kanan bawah
    (wadah #kontrol-efek di app.vue).
  - Saat di-hover (mouse) tombol melebar dan menampilkan tulisan;
    menutup lagi 0,5 detik setelah kursor pergi.
  - Saat diklik/disentuh, tulisan (yang sudah berganti) tampil sebentar
    lalu menutup sendiri setelah 0,5 detik. Di HP/perangkat sentuh tulisan
    tidak ditampilkan; cukup ikonnya yang berubah.
  - Saat nonaktif, ikon menjadi abu-abu pudar dan tulisan ikut abu-abu.

  Ukuran ditetapkan lengkap di sini karena halaman detail punya gaya umum
  untuk semua <button> (tinggi 48px, huruf tebal) yang tidak boleh ikut
  mengubah tombol ini.
*/
const props = defineProps<{
  ikon: string;
  /** Nama efek, mis. "salju" atau "kembang api". */
  nama: string;
  nyala: boolean;
  /** Urutan dari kanan (0 = paling kanan, default: tombol efek). */
  tingkat?: number;
  /** Kata kerja label, default "Matikan"/"Nyalakan". */
  kataNyala?: string;
  kataMati?: string;
}>();

const emit = defineEmits<{ toggle: [] }>();

const TUTUP_SETELAH = 500; // ms

const label = computed(
  () =>
    `${props.nyala ? props.kataMati || "Matikan" : props.kataNyala || "Nyalakan"} ${props.nama}`,
);

const terbuka = ref(false);
let hoverMouse = false;
let timerTutup: ReturnType<typeof setTimeout> | undefined;

function buka() {
  clearTimeout(timerTutup);
  terbuka.value = true;
}

function tutupNanti() {
  clearTimeout(timerTutup);
  timerTutup = setTimeout(() => (terbuka.value = false), TUTUP_SETELAH);
}

function onPointerEnter(e: PointerEvent) {
  if (e.pointerType !== "mouse") return;
  hoverMouse = true;
  buka();
}

function onPointerLeave(e: PointerEvent) {
  if (e.pointerType !== "mouse") return;
  hoverMouse = false;
  tutupNanti();
}

function onClick() {
  emit("toggle");
  buka();
  // Masih di-hover mouse: tetap terbuka sampai kursor pergi.
  if (!hoverMouse) tutupNanti();
}

onBeforeUnmount(() => clearTimeout(timerTutup));
</script>

<template>
  <Teleport to="#kontrol-efek">
    <button
      type="button"
      class="efek-toggle"
      :class="{ mati: !nyala, terbuka }"
      :aria-pressed="nyala"
      :aria-label="label"
      :style="{ order: -(tingkat ?? 0) }"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @click="onClick"
    >
      <span class="ikon" aria-hidden="true">{{ ikon }}</span>
      <span class="teks" aria-hidden="true">{{ label }}</span>
    </button>
  </Teleport>
</template>

<style scoped>
.efek-toggle {
  --ukuran: 40px;

  display: flex;
  align-items: center;
  width: auto;
  min-width: 0;
  height: var(--ukuran);
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
  white-space: nowrap;
  color: #0b2e6f;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #dbe6f5;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  cursor: pointer;
  pointer-events: auto;
  transition:
    background 0.2s,
    color 0.2s;
}

.efek-toggle .ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: calc(var(--ukuran) - 2px);
  height: 100%;
  font-size: 16px;
  transition:
    filter 0.2s,
    opacity 0.2s;
}

/* Tulisan tersembunyi; muncul dengan animasi melebar saat .terbuka */
.efek-toggle .teks {
  max-width: 0;
  padding-right: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    max-width 0.3s ease,
    padding 0.3s ease,
    opacity 0.2s ease;
}

.efek-toggle.terbuka .teks {
  max-width: 180px;
  padding-right: 14px;
  opacity: 1;
}

.efek-toggle:hover {
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
}

.efek-toggle.mati {
  color: #8a94a6;
}

.efek-toggle.mati .ikon {
  filter: grayscale(1);
  opacity: 0.55;
}

.efek-toggle:focus-visible {
  outline: 2px solid #0d6efd;
  outline-offset: 2px;
}

/*
  HP & perangkat sentuh: tombol tetap bulat (ikon saja), tulisan tidak
  ditampilkan saat diklik/disentuh. Keterangan tetap ada lewat aria-label.
*/
@media (max-width: 768px), (hover: none) {
  .efek-toggle .teks {
    display: none;
  }
}

@media (max-width: 768px) {
  .efek-toggle {
    --ukuran: 36px;
  }
}
</style>
