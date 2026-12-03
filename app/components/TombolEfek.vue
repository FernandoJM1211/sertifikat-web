<script setup lang="ts">
/*
  Tombol nyala/mati efek musiman (pojok kanan bawah).
  - Layar lebar: ikon + tulisan (bentuk pil).
  - Layar kecil (<= 768px): ikon saja (bentuk bulat).
  Saat nonaktif, ikon menjadi abu-abu pudar dan tulisan ikut abu-abu.

  Ukuran ditetapkan lengkap di sini karena halaman detail punya gaya umum
  untuk semua <button> (tinggi 48px, huruf tebal) yang tidak boleh ikut
  mengubah tombol ini.
*/
const props = defineProps<{
  ikon: string;
  /** Nama efek, mis. "salju" atau "kembang api". */
  nama: string;
  nyala: boolean;
  /** Urutan dari bawah (0 = paling bawah) agar tombol tidak bertumpuk. */
  tingkat?: number;
  /** Kata kerja label, default "Matikan"/"Nyalakan". */
  kataNyala?: string;
  kataMati?: string;
}>();

defineEmits<{ toggle: [] }>();

const label = computed(
  () =>
    `${props.nyala ? props.kataMati || "Matikan" : props.kataNyala || "Nyalakan"} ${props.nama}`,
);
</script>

<template>
  <button
    type="button"
    class="efek-toggle"
    :class="{ mati: !nyala }"
    :aria-pressed="nyala"
    :aria-label="label"
    :title="label"
    :style="{ '--tingkat': tingkat ?? 1 }"
    @click="$emit('toggle')"
  >
    <span class="ikon" aria-hidden="true">{{ ikon }}</span>
    <span class="teks" aria-hidden="true">{{ label }}</span>
  </button>
</template>

<style scoped>
.efek-toggle {
  position: fixed;
  right: 20px;
  bottom: calc(20px + var(--tingkat, 1) * 46px);
  z-index: 9001;
  display: flex;
  align-items: center;
  gap: 6px;
  width: auto;
  height: auto;
  min-width: 0;
  margin: 0;
  padding: 8px 14px;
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
  transition:
    background 0.2s,
    color 0.2s,
    transform 0.2s;
}

.efek-toggle .ikon {
  font-size: 15px;
  transition:
    filter 0.2s,
    opacity 0.2s;
}

.efek-toggle:hover {
  background: #ffffff;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  transform: scale(1.04);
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

@media (max-width: 768px) {
  .efek-toggle {
    right: 12px;
    bottom: calc(12px + var(--tingkat, 1) * 44px);
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
  }

  .efek-toggle .ikon {
    font-size: 16px;
  }

  .efek-toggle .teks {
    display: none;
  }
}
</style>
