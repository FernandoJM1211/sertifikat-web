<script setup lang="ts">
/*
  Tombol DigiBot (chatbot Direktorat) di kanan bawah, paling kiri dari
  deretan tombol (sebelah tombol salju/kembang api).

  - Berupa ikon bulat berlogo DigiBot; saat di-hover tombol melebar dan
    menampilkan "Tanya DigiBot", lalu menutup 1 detik setelah kursor pergi
    (sama seperti tombol efek).
  - Diklik: membuka DigiBot di tab baru. DigiBot tidak bisa ditampilkan di
    dalam portal (iframe) karena situsnya mengirim X-Frame-Options:
    SAMEORIGIN dan CSP frame-ancestors 'self'.
*/
const DIGIBOT_URL = "https://digibot-tekdijar.vercel.app/";
</script>

<template>
  <a
    class="tombol-digibot"
    :href="DIGIBOT_URL"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Tanya DigiBot (chatbot, dibuka di tab baru)"
  >
    <span class="ikon" aria-hidden="true">
      <img src="/images/digibot-kepala.svg" alt="" width="22" height="23" />
    </span>
    <span class="teks" aria-hidden="true">Tanya DigiBot</span>
  </a>
</template>

<style scoped>
/* Bentuk & ukuran mengikuti TombolEfek.vue */
.tombol-digibot {
  --ukuran: 40px;

  order: -2; /* paling kiri di #kontrol-efek */
  display: flex;
  align-items: center;
  height: var(--ukuran);
  overflow: hidden;
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1;
  white-space: nowrap;
  color: #0b2e6f;
  text-decoration: none;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #dbe6f5;
  border-radius: 999px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  pointer-events: auto;
  transition: background 0.2s;
}

.tombol-digibot:hover {
  background: #ffffff;
}

.tombol-digibot:focus-visible {
  outline: 2px solid #0d6efd;
  outline-offset: 2px;
}

.ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: calc(var(--ukuran) - 2px);
  height: 100%;
}

.ikon img {
  display: block;
  width: 22px;
  height: auto;
}

/*
  Tulisan tersembunyi; melebar saat hover/fokus. Saat kursor pergi,
  tulisan bertahan 1 detik (transition-delay) baru menutup.
*/
.teks {
  max-width: 0;
  padding-right: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    max-width 0.3s ease 1s,
    padding 0.3s ease 1s,
    opacity 0.2s ease 1s;
}

.tombol-digibot:hover .teks,
.tombol-digibot:focus-visible .teks {
  max-width: 160px;
  padding-right: 14px;
  opacity: 1;
  transition-delay: 0s;
}

@media (max-width: 768px) {
  .tombol-digibot {
    --ukuran: 36px;
  }

  .ikon img {
    width: 20px;
  }
}
</style>
