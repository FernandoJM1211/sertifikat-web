<script setup lang="ts">
/*
  Tombol DigiBot (chatbot Direktorat) di kanan bawah, paling kiri dari
  deretan tombol (sebelah tombol salju/kembang api).

  Ikon robot (sama dengan logo di header DigiBot) dianimasikan dengan CSS
  agar menarik perhatian:
  - Diam  : sesekali bergoyang, berkedip, lampu antena berkedip merah.
  - Hover : tulisan "Klik aku!" muncul, robot bergoyang senang, mata
            berubah jadi mata senang (^ ^), lampu antena menyala hijau.
  Tulisan menutup 0,5 detik setelah kursor pergi (sama seperti tombol efek).

  Diklik: membuka DigiBot di tab baru. DigiBot tidak bisa ditampilkan di
  dalam portal (iframe) karena situsnya mengirim X-Frame-Options:
  SAMEORIGIN dan CSP frame-ancestors 'self'.
*/
// DIGIBOT_URL: app/utils/digibot.ts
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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="url(#digibot-gradasi)"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <defs>
          <linearGradient
            id="digibot-gradasi"
            x1="4"
            y1="3"
            x2="28"
            y2="27"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stop-color="#cb5eee" />
            <stop offset="1" stop-color="#4be1ec" />
          </linearGradient>
        </defs>

        <g class="bot-kepala">
          <!-- Antena + lampu -->
          <path d="M16 9.5V6" />
          <circle class="bot-lampu" cx="16" cy="4.2" r="1.9" stroke="none" />

          <!-- Kepala & telinga -->
          <rect x="6" y="9.5" width="20" height="15" rx="5.5" />
          <path d="M3.5 15.5v4M28.5 15.5v4" />

          <!-- Mata biasa (berkedip) -->
          <g class="bot-mata">
            <ellipse cx="12" cy="16.5" rx="1.7" ry="2.1" fill="url(#digibot-gradasi)" stroke="none" />
            <ellipse cx="20" cy="16.5" rx="1.7" ry="2.1" fill="url(#digibot-gradasi)" stroke="none" />
          </g>

          <!-- Mata senang ^ ^ (saat hover) -->
          <path class="bot-mata-senang" d="M10.2 17.4l1.8-2 1.8 2M18.2 17.4l1.8-2 1.8 2" />

          <!-- Mulut: senyum biasa / senyum lebar saat hover -->
          <path class="bot-mulut" d="M13 21c1.9 1.3 4.1 1.3 6 0" />
          <path class="bot-mulut-senang" d="M12 20.3c2.4 2.4 5.6 2.4 8 0" />
        </g>
      </svg>
    </span>
    <span class="teks" aria-hidden="true">Klik aku!</span>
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
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  color: #7c3aed;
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

.ikon svg {
  display: block;
  width: 26px;
  height: 26px;
  overflow: visible;
}

/* Semua bagian robot berputar/membesar dari titik tengahnya sendiri. */
.bot-kepala,
.bot-mata {
  transform-box: fill-box;
  transform-origin: center;
}

/* ---------- Keadaan diam ---------- */

.bot-kepala {
  animation: bot-goyang 4s ease-in-out infinite;
}

.bot-mata {
  animation: bot-kedip 4.5s infinite;
}

.bot-lampu {
  fill: #ef4444;
  animation: bot-lampu-merah 1.2s ease-in-out infinite;
}

.bot-mata-senang,
.bot-mulut-senang {
  opacity: 0;
}

/* Sesekali bergoyang, lalu diam */
@keyframes bot-goyang {
  0%,
  70%,
  100% {
    transform: rotate(0);
  }
  74% {
    transform: rotate(-12deg);
  }
  78% {
    transform: rotate(10deg);
  }
  82% {
    transform: rotate(-8deg);
  }
  86% {
    transform: rotate(5deg);
  }
  90% {
    transform: rotate(0);
  }
}

@keyframes bot-kedip {
  0%,
  92%,
  100% {
    transform: scaleY(1);
  }
  95% {
    transform: scaleY(0.1);
  }
}

@keyframes bot-lampu-merah {
  0%,
  100% {
    opacity: 1;
    filter: drop-shadow(0 0 1.5px #ef4444);
  }
  50% {
    opacity: 0.35;
    filter: none;
  }
}

/* ---------- Saat di-hover: senang! ---------- */

.tombol-digibot:hover .bot-kepala,
.tombol-digibot:focus-visible .bot-kepala {
  animation: bot-senang 0.5s ease-in-out infinite;
}

.tombol-digibot:hover .bot-mata,
.tombol-digibot:hover .bot-mulut,
.tombol-digibot:focus-visible .bot-mata,
.tombol-digibot:focus-visible .bot-mulut {
  opacity: 0;
}

.tombol-digibot:hover .bot-mata-senang,
.tombol-digibot:hover .bot-mulut-senang,
.tombol-digibot:focus-visible .bot-mata-senang,
.tombol-digibot:focus-visible .bot-mulut-senang {
  opacity: 1;
}

.tombol-digibot:hover .bot-lampu,
.tombol-digibot:focus-visible .bot-lampu {
  fill: #22c55e;
  animation: none;
  opacity: 1;
  filter: drop-shadow(0 0 2px #22c55e);
}

@keyframes bot-senang {
  0%,
  100% {
    transform: rotate(-10deg) translateY(0);
  }
  50% {
    transform: rotate(10deg) translateY(-1.5px);
  }
}

/*
  Tulisan tersembunyi; melebar saat hover/fokus. Saat kursor pergi,
  tulisan bertahan 0,5 detik (transition-delay) baru menutup.
*/
.teks {
  max-width: 0;
  padding-right: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    max-width 0.3s ease 0.5s,
    padding 0.3s ease 0.5s,
    opacity 0.2s ease 0.5s;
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

  .ikon svg {
    width: 24px;
    height: 24px;
  }
}

/*
  HP & perangkat sentuh: tombol tetap bulat (ikon saja), tulisan tidak
  ditampilkan saat diklik/disentuh. Keterangan tetap ada lewat aria-label.
*/
@media (max-width: 768px), (hover: none) {
  .teks {
    display: none;
  }
}

/* Pengunjung yang memilih "kurangi animasi": robot diam. */
@media (prefers-reduced-motion: reduce) {
  .bot-kepala,
  .bot-mata,
  .bot-lampu,
  .tombol-digibot:hover .bot-kepala {
    animation: none;
  }
}
</style>
