/**
 * Satu baris pada sheet "Kegiatan".
 * Field opsional bernilai undefined jika kolomnya tidak ada di spreadsheet,
 * dan "" jika kolomnya ada tetapi selnya kosong.
 */
export interface Kegiatan {
  status: string;
  kode: string;
  nama: string;
  flyer: string;
  /** "DD/MM/YYYY" */
  tanggal: string;
  /** "HH:MM" (24 jam, WIB) */
  waktu: string;
  /** "HH:MM" (24 jam, WIB) */
  waktuSelesai: string;
  deskripsi: string;
  zoom?: string;
  youtube?: string;
  virtualBackground?: string;
  presensi?: string;
  files?: string;
}

/** Detail kegiatan untuk halaman kegiatan. */
export interface KegiatanDetail extends Kegiatan {
  /** Sheet peserta untuk kegiatan ini sudah ada di spreadsheet. */
  sertifikatTersedia: boolean;
}

/** Data ringkas untuk kartu di beranda. */
export type KegiatanRingkas = Pick<
  Kegiatan,
  "kode" | "nama" | "flyer" | "tanggal" | "waktu" | "waktuSelesai" | "status"
>;

/** Satu baris peserta pada sheet per kegiatan (nama sheet = kode kegiatan). */
export interface Sertifikat {
  nama: string;
  instansi: string;
  kegiatan: string;
  sertifikat: string;
  sheet: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  total?: number;
  data?: T;
}
