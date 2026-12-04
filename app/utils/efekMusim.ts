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

const KEY_UJI_COBA = "efek_uji_coba";

/**
 * Mode uji coba dari ?efek= di URL:
 * ?efek=salju, ?efek=kembang-api (paksa tampil), ?efek=off (sembunyikan semua),
 * ?efek=normal (kembali mengikuti jadwal).
 * Pilihan diingat selama tab browser masih terbuka, jadi tetap berlaku saat
 * berpindah ke halaman lain.
 */
export function paramEfek(): string | null {
  const dariUrl = new URLSearchParams(window.location.search).get("efek");

  try {
    if (dariUrl === "normal") {
      sessionStorage.removeItem(KEY_UJI_COBA);
      return null;
    }
    if (dariUrl) {
      sessionStorage.setItem(KEY_UJI_COBA, dariUrl);
      return dariUrl;
    }
    return sessionStorage.getItem(KEY_UJI_COBA);
  } catch {
    return dariUrl === "normal" ? null : dariUrl;
  }
}

export type WaktuLangit = "pagi" | "siang" | "sore" | "malam";
export const URUTAN_WAKTU: WaktuLangit[] = ["pagi", "siang", "sore", "malam"];
const KEY_UJI_WAKTU = "waktu_uji_coba";

/**
 * Waktu langit menurut jam di perangkat pengunjung:
 * pagi 05–10, siang 10–15, sore 15–18, malam 18–05.
 */
export function waktuSekarang(): WaktuLangit {
  const jam = new Date().getHours();
  if (jam >= 5 && jam < 10) return "pagi";
  if (jam >= 10 && jam < 15) return "siang";
  if (jam >= 15 && jam < 18) return "sore";
  return "malam";
}

/**
 * Mode uji coba langit dari ?waktu= di URL:
 * ?waktu=pagi|siang|sore|malam (paksa satu waktu),
 * ?waktu=demo (berputar pagi→siang→sore→malam dalam 1 menit),
 * ?waktu=normal (kembali mengikuti jam perangkat).
 * Diingat selama tab browser masih terbuka.
 */
export function paramWaktu(): WaktuLangit | "demo" | null {
  const sah = (v: string | null) =>
    v === "demo" || URUTAN_WAKTU.includes(v as WaktuLangit)
      ? (v as WaktuLangit | "demo")
      : null;
  const dariUrl = new URLSearchParams(window.location.search).get("waktu");

  try {
    if (dariUrl === "normal") {
      sessionStorage.removeItem(KEY_UJI_WAKTU);
      return null;
    }
    if (sah(dariUrl)) {
      sessionStorage.setItem(KEY_UJI_WAKTU, dariUrl!);
      return sah(dariUrl);
    }
    return sah(sessionStorage.getItem(KEY_UJI_WAKTU));
  } catch {
    return sah(dariUrl);
  }
}

/**
 * Event yang dikirim saat pengunjung menekan tombol salju
 * (detail: true = salju dinyalakan, false = dimatikan).
 */
export const EVENT_SALJU = "efek-salju-diubah";

/** Pilihan pengunjung mematikan efek (diingat di browser). */
export function efekDimatikan(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/**
 * Ikuti perubahan pilihan dari tab/jendela lain di situs yang sama,
 * agar tombol di semua halaman yang terbuka tetap sinkron.
 * Mengembalikan fungsi untuk berhenti memantau.
 */
export function pantauPilihanEfek(
  key: string,
  onUbah: (nyala: boolean) => void,
): () => void {
  const handler = (e: StorageEvent) => {
    if (e.key === key) onUbah(e.newValue !== "1");
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function simpanPilihanEfek(key: string, nyala: boolean) {
  try {
    if (nyala) localStorage.removeItem(key);
    else localStorage.setItem(key, "1");
  } catch {
    // Penyimpanan diblokir browser: pilihan hanya berlaku di halaman ini.
  }
}
