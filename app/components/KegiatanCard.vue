<script setup lang="ts">
import type { KegiatanRingkas } from "#shared/types";

const props = defineProps<{
  item: KegiatanRingkas;
  status: StatusKegiatan;
}>();

const url = computed(() => `/kegiatan/${encodeURIComponent(props.item.kode)}`);

/*
  Pindah halaman tanpa muat ulang (musik latar tetap berlanjut), dengan
  animasi flyer membesar ke halaman detail (lihat useTransisiFlyer).
*/
const transisi = useTransisiFlyer();

const namaTransisi = computed(() =>
  transisi.kode.value === props.item.kode ? NAMA_TRANSISI_FLYER : undefined,
);

function buka(e: MouseEvent) {
  if (!klikBiasa(e)) return; // Ctrl/Cmd-klik: biarkan browser buka tab baru
  e.preventDefault();

  transisi.pindah(
    url.value,
    { kode: props.item.kode, flyer: props.item.flyer },
    () => stylesheetSiap("/css/kegiatan.css") && gambarSiap("#info-flyer"),
  );
}
</script>

<template>
  <a
    :href="url"
    class="kegiatan-card fade-in"
    :data-kode="item.kode"
    @click="buka"
  >
    <div class="card-image">
      <img
        :src="driveThumbnail(item.flyer)"
        :alt="item.nama"
        :style="{ viewTransitionName: namaTransisi }"
        loading="lazy"
        decoding="async"
        draggable="false"
      />
    </div>

    <div class="card-content">
      <div class="card-meta">
        <div class="card-date">📅 {{ item.tanggal }}</div>

        <div class="card-status" :class="status.className">
          {{ status.text }}
        </div>
      </div>

      <h3>{{ item.nama }}</h3>
    </div>
  </a>
</template>
