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
</template>

<style>
.halaman-enter-active,
.halaman-leave-active {
  transition: opacity 0.18s ease;
}

.halaman-enter-from,
.halaman-leave-to {
  opacity: 0;
}
</style>
