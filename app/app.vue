<script setup lang="ts">
// Saat animasi zoom flyer berjalan (useTransisiFlyer), transisi memudar
// dimatikan karena browser sudah menganimasikan pergantian halaman.
const { berjalan: zoomFlyer } = useTransisiFlyer();
const transisiHalaman = computed(() =>
  zoomFlyer.value ? false : { name: "halaman", mode: "out-in" as const },
);

// Vercel Web Analytics
useHead({
  link: [
    { rel: "stylesheet", href: "/css/skm-popup.css" },
    // Stylesheet tiap halaman diambil lebih awal agar perpindahan halaman
    // (tanpa muat ulang) langsung memakai file dari cache.
    { rel: "prefetch", href: "/css/home.css", as: "style" },
    { rel: "prefetch", href: "/css/kegiatan.css", as: "style" },
  ],
  script: [
    {
      innerHTML:
        "window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };",
    },
    { src: "/_vercel/insights/script.js", defer: true },
  ],
});
</script>

<template>
  <!--
    Transisi memudar saat pindah halaman: beranda dan detail memakai
    stylesheet berbeda, dan transisi ini menutupi saat pergantiannya.
  -->
  <NuxtPage :transition="transisiHalaman" />
  <SkmPopup />
  <EfekSalju />
  <EfekKembangApi />
  <MusikLatar />

  <!--
    Kanan bawah, dari kanan ke kiri: tombol efek (salju/kembang api),
    tombol musik, DigiBot. Tombol efek & musik masuk lewat <Teleport> dari
    TombolEfek; urutan diatur dengan CSS order.
  -->
  <div id="kontrol-efek" class="kontrol-efek">
    <TombolDigibot />
  </div>

  <!-- Kiri bawah: badge kredit musik (lewat <Teleport> dari MusikLatar) -->
  <div id="kontrol-kiri" class="kontrol-kiri"></div>
</template>

<style>
/* Tombol DigiBot, efek & musik (kanan bawah) dan badge musik (kiri bawah). */
.kontrol-efek,
.kontrol-kiri {
  position: fixed;
  bottom: 20px;
  z-index: 9001; /* di atas efek (9000), di bawah popup SKM (9999) */
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: none; /* hanya tombolnya yang bisa diklik */
}

.kontrol-efek {
  right: 20px;
}

.kontrol-kiri {
  left: 20px;
}

@media (max-width: 768px) {
  .kontrol-efek,
  .kontrol-kiri {
    bottom: 12px;
  }

  .kontrol-efek {
    right: 12px;
  }

  .kontrol-kiri {
    left: 12px;
  }
}

.halaman-enter-active,
.halaman-leave-active {
  transition: opacity 0.18s ease;
}

.halaman-enter-from,
.halaman-leave-to {
  opacity: 0;
}
/*
  Animasi zoom flyer kartu <-> halaman detail (useTransisiFlyer).
  Flyer meluncur & berubah ukuran; sisa halaman memudar.
*/
::view-transition-group(flyer-kegiatan) {
  animation-duration: 0.45s;
  animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
  border-radius: 12px;
  overflow: hidden;
}

::view-transition-old(flyer-kegiatan),
::view-transition-new(flyer-kegiatan) {
  height: 100%;
  object-fit: cover;
}

/* Halaman lama cepat hilang agar tidak tampak bertumpuk dengan yang baru. */
::view-transition-old(root) {
  animation-duration: 0.18s;
}

::view-transition-new(root) {
  animation-duration: 0.35s;
}
</style>
