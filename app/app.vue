<script setup lang="ts">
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
  <NuxtPage :transition="{ name: 'halaman', mode: 'out-in' }" />
  <SkmPopup />
  <EfekSalju />
  <EfekKembangApi />
  <MusikLatar />

  <!-- Wadah tombol efek & musik (diisi lewat <Teleport> dari TombolEfek) -->
  <div id="kontrol-efek" class="kontrol-efek"></div>
</template>

<style>
/* Tombol efek & musik berjajar horizontal di pojok kanan bawah. */
.kontrol-efek {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9001; /* di atas efek (9000), di bawah popup SKM (9999) */
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: none; /* hanya tombolnya yang bisa diklik */
}

@media (max-width: 768px) {
  .kontrol-efek {
    right: 12px;
    bottom: 12px;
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
</style>
