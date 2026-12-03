<script setup lang="ts">
/*
  Kartu "Butuh Bantuan?" di setiap tab halaman detail.
  Mengenalkan DigiBot sebagai langkah pertama (cepat, 24 jam), lalu
  WhatsApp panitia jika kendala belum teratasi.
*/
defineProps<{
  /** Pakai teks pendek (dipakai di tab Sertifikat). */
  singkat?: boolean;
}>();

const WHATSAPP_URL = "https://wa.me/6287782214464";
</script>

<template>
  <div class="hotline-card">
    <h3>📞 Butuh Bantuan?</h3>

    <p v-if="singkat">
      Tanyakan dulu ke <strong class="nama-digibot">DigiBot</strong>, asisten
      virtual kami yang siap menjawab 24 jam tanpa antre. Jika kendala belum
      teratasi, silakan hubungi Panitia melalui WhatsApp.
    </p>

    <p v-else>
      Punya pertanyaan? Tanyakan dulu ke
      <strong class="nama-digibot">DigiBot</strong>, asisten virtual Direktorat
      Teknologi dan Digitalisasi Pembelajaran yang siap menjawab 24 jam, tanpa
      perlu antre. Jika kendala presensi, akses streaming, file pendukung,
      maupun sertifikat kegiatan belum teratasi, silakan hubungi Panitia
      melalui WhatsApp.
    </p>

    <div class="hotline-aksi">
      <a
        :href="DIGIBOT_URL"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-digibot"
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M16 9.5V6" />
          <circle cx="16" cy="4.2" r="1.8" fill="currentColor" stroke="none" />
          <rect x="6" y="9.5" width="20" height="15" rx="5.5" />
          <path d="M3.5 15.5v4M28.5 15.5v4" />
          <ellipse cx="12" cy="16.5" rx="1.7" ry="2.1" fill="currentColor" stroke="none" />
          <ellipse cx="20" cy="16.5" rx="1.7" ry="2.1" fill="currentColor" stroke="none" />
          <path d="M13 21c1.9 1.3 4.1 1.3 6 0" />
        </svg>
        Tanya DigiBot
      </a>

      <a :href="WHATSAPP_URL" target="_blank" rel="noopener noreferrer" class="btn-wa">
        💬 Hubungi via WhatsApp
      </a>
    </div>
  </div>
</template>

<style scoped>
.nama-digibot {
  color: #7c3aed;
}

.hotline-aksi {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

/* Warna khas DigiBot (ungu -> toska), dibuat lebih pekat agar teks terbaca */
.btn-digibot {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  height: 46px;
  padding: 0 22px;
  font-size: 14px; /* sama dengan tombol WhatsApp */
  font-weight: 600;
  color: #ffffff;
  text-decoration: none;
  background: linear-gradient(135deg, #9333ea 0%, #0891b2 100%);
  border-radius: 10px;
  box-shadow: 0 6px 16px rgba(147, 51, 234, 0.25);
  transition:
    transform 0.2s,
    box-shadow 0.2s,
    filter 0.2s;
}

.btn-digibot svg {
  width: 22px;
  height: 22px;
}

.btn-digibot:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
  box-shadow: 0 10px 22px rgba(147, 51, 234, 0.32);
}

.btn-digibot:focus-visible {
  outline: 2px solid #0d6efd;
  outline-offset: 2px;
}

@media (max-width: 480px) {
  .btn-digibot,
  .hotline-aksi .btn-wa {
    width: 100%;
  }
}
</style>
