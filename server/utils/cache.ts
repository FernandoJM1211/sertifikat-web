import type { Kegiatan, Sertifikat } from "#shared/types";

/** Lama data spreadsheet disimpan di memori sebelum diambil ulang. */
export const CACHE_DURATION = 5 * 60 * 1000;

export interface CacheEntry<T> {
  data: T | null;
  time: number;
  /** Promise yang sedang berjalan, agar request bersamaan cukup menunggu satu pengambilan. */
  loading: Promise<T> | null;
}

export function cacheEntry<T>(): CacheEntry<T> {
  return { data: null, time: 0, loading: null };
}

/** Mengembalikan data dari cache, atau memuat ulang jika sudah kedaluwarsa. */
export async function denganCache<T>(
  entry: CacheEntry<T>,
  loader: () => Promise<T>,
): Promise<T> {
  if (entry.data !== null && Date.now() - entry.time < CACHE_DURATION) {
    return entry.data;
  }

  if (entry.loading) return entry.loading;

  entry.loading = loader().then((data) => {
    entry.data = data;
    entry.time = Date.now();
    return data;
  });

  try {
    return await entry.loading;
  } finally {
    entry.loading = null;
  }
}

/** Cache di memori instance server. */
export const cache = {
  kegiatan: cacheEntry<Kegiatan[]>(),
  /** Daftar nama sheet di spreadsheet. */
  sheets: cacheEntry<string[]>(),
  /** Data peserta per kegiatan; kunci = nama sheet (kode kegiatan). */
  sertifikat: new Map<string, CacheEntry<Sertifikat[]>>(),

  version: "2.1.0",
  buildTime: new Date().toISOString(),
};
