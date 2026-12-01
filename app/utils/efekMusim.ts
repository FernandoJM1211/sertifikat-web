/*
  Utilitas bersama untuk efek musiman (salju, kembang api, dst.).
  Dipakai hanya di sisi browser (komponen *.client.vue).
*/

/** Periode tampil, format "BB-TT" (bulan-tanggal, WIB). Berlaku setiap tahun. */
export interface PeriodeEfek {
  mulai: string;
  selesai: string;
}

const WIB_OFFSET = 7 * 60 * 60 * 1000;

/**
 * true jika hari ini (WIB) masuk periode. null = selalu tampil.
 * Mendukung periode yang melewati pergantian tahun, mis. 12-15 s.d. 01-06.
 */
export function dalamPeriodeEfek(periode: PeriodeEfek | null): boolean {
  if (!periode) return true;

  const wib = new Date(Date.now() + WIB_OFFSET);
  const bb = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const tt = String(wib.getUTCDate()).padStart(2, "0");
  const hariIni = `${bb}-${tt}`;
  const { mulai, selesai } = periode;

  return mulai <= selesai
    ? hariIni >= mulai && hariIni <= selesai
    : hariIni >= mulai || hariIni <= selesai;
}

/** Pengunjung mengaktifkan "kurangi animasi" di perangkatnya. */
export function kurangiAnimasi(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Nilai ?efek= di URL untuk uji coba:
 * ?efek=salju, ?efek=kembang-api (paksa tampil), ?efek=off (sembunyikan semua).
 */
export function paramEfek(): string | null {
  return new URLSearchParams(window.location.search).get("efek");
}

/** Pilihan pengunjung mematikan efek (diingat di browser). */
export function efekDimatikan(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function simpanPilihanEfek(key: string, nyala: boolean) {
  try {
    if (nyala) localStorage.removeItem(key);
    else localStorage.setItem(key, "1");
  } catch {
    // Penyimpanan diblokir browser: pilihan hanya berlaku di halaman ini.
  }
}
