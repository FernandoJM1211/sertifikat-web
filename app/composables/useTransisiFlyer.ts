/*
  Animasi "zoom" flyer saat pindah antara kartu kegiatan (beranda) dan
  halaman detail, memakai View Transitions bawaan browser.

  - Kartu diklik: flyer di kartu membesar & meluncur ke posisi flyer di
    halaman detail. Tombol "Kembali": kebalikannya.
  - Browser menandai kedua gambar sebagai elemen yang sama lewat
    view-transition-name "flyer-kegiatan" (hanya pada kartu yang diklik
    dan flyer di halaman detail).
  - Alamat flyer dari kartu dibawa ke halaman detail agar flyer (sudah ada
    di cache browser) langsung tampil, tanpa menunggu data detail dimuat.
  - Browser yang belum mendukung, atau pengunjung yang memilih "kurangi
    animasi": pindah halaman biasa (transisi memudar seperti sebelumnya).

  Ringan: animasi dikerjakan browser (GPU), tanpa library tambahan.
*/

export const NAMA_TRANSISI_FLYER = "flyer-kegiatan";

/** Lama maksimal menunggu halaman tujuan siap sebelum animasi dimulai. */
const BATAS_TUNGGU = 800; // ms

/*
  Cek berkala dengan setTimeout (bukan requestAnimationFrame): selama
  View Transition menunggu, browser menunda frame sehingga
  requestAnimationFrame tidak berjalan.
*/
function tungguSampai(siap: () => boolean, batas: number): Promise<void> {
  return new Promise((selesai) => {
    const mulai = performance.now();
    const cek = () => {
      if (siap() || performance.now() - mulai > batas) selesai();
      else setTimeout(cek, 20);
    };
    cek();
  });
}

/** Stylesheet halaman (mis. /css/kegiatan.css) sudah terpasang & termuat. */
export function stylesheetSiap(href: string) {
  return Array.from(document.styleSheets).some((s) => s.href?.endsWith(href));
}

/** Gambar sudah tampil (termuat dan tidak disembunyikan skeleton). */
export function gambarSiap(selector: string) {
  const img = document.querySelector<HTMLImageElement>(selector);
  return (
    !!img &&
    img.complete &&
    img.naturalWidth > 0 &&
    !img.classList.contains("img-loading")
  );
}

/** Klik biasa (bukan Ctrl/Cmd/Shift-klik untuk membuka tab baru). */
export function klikBiasa(e: MouseEvent) {
  return !(e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
}

export function useTransisiFlyer() {
  /** Kode kegiatan yang flyer-nya sedang/terakhir dianimasikan. */
  const kode = useState("transisi-flyer-kode", () => "");
  /** Link flyer dari kartu, dipakai halaman detail sebelum data dimuat. */
  const flyer = useState("transisi-flyer-url", () => "");
  /** Selama animasi, transisi memudar halaman (app.vue) dimatikan. */
  const berjalan = useState("transisi-flyer-berjalan", () => false);

  function didukung() {
    return (
      "startViewTransition" in document &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /**
   * Pindah ke `url` dengan animasi flyer.
   * `siap`: halaman tujuan sudah siap difoto browser (stylesheet & gambar).
   */
  async function pindah(
    url: string,
    data: { kode: string; flyer?: string },
    siap: () => boolean,
  ) {
    kode.value = data.kode;
    if (data.flyer) flyer.value = data.flyer;

    if (!didukung()) {
      await navigateTo(url);
      return;
    }

    berjalan.value = true;
    await nextTick(); // nama transisi sudah terpasang sebelum "foto lama"

    const transisi = document.startViewTransition(async () => {
      await navigateTo(url);
      await nextTick();
      await tungguSampai(siap, BATAS_TUNGGU);
    });

    try {
      await transisi.finished;
    } catch {
      // Transisi dibatalkan browser: halaman tetap berpindah.
    } finally {
      berjalan.value = false;
    }
  }

  return { kode, flyer, berjalan, pindah };
}
