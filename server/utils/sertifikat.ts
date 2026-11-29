import type { Sertifikat } from "#shared/types";

/** Judul kolom yang dikenali di sheet peserta (huruf besar/kecil diabaikan). */
const KOLOM_PESERTA = {
  nama: { judul: ["Nama Lengkap", "Nama", "Nama Peserta"], wajib: true },
  instansi: { judul: ["Instansi", "Asal Instansi", "Unit Kerja"] },
  kegiatan: { judul: ["Kegiatan", "Nama Kegiatan"] },
  sertifikat: { judul: ["Sertifikat", "Link Sertifikat"], wajib: true },
} satisfies Record<keyof Omit<Sertifikat, "sheet">, KolomSpec>;

/** Daftar nama sheet di spreadsheet (dengan cache). */
function loadNamaSheet(): Promise<string[]> {
  return denganCache(cache.sheets, async () => {
    const sheets = await getSheetsService();

    const spreadsheet = await sheets.spreadsheets.get({
      spreadsheetId: getSpreadsheetId(),
      fields: "sheets(properties(title))",
    });

    return (spreadsheet.data.sheets || [])
      .map((sheet) => sheet.properties?.title || "")
      .filter(Boolean);
  });
}

/**
 * Nama sheet peserta untuk sebuah kode kegiatan.
 * Hanya sheet yang namanya sama dengan kode kegiatan yang dipakai, sehingga
 * sheet lain (mis. "Master", rekap, template) tidak pernah dibaca.
 */
export async function cariSheetPeserta(kode: string) {
  const target = kode.trim();
  if (!target) return undefined;

  const daftar = (await loadNamaSheet()).filter((t) => t !== SHEET_KEGIATAN);

  return (
    daftar.find((t) => t === target) ||
    daftar.find((t) => t.toUpperCase() === target.toUpperCase())
  );
}

/** Data peserta dari satu sheet kegiatan (dengan cache per sheet). */
function loadPeserta(namaSheet: string): Promise<Sertifikat[]> {
  let entry = cache.sertifikat.get(namaSheet);

  if (!entry) {
    entry = cacheEntry<Sertifikat[]>();
    cache.sertifikat.set(namaSheet, entry);
  }

  return denganCache(entry, async () => {
    const sheets = await getSheetsService();

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: `'${namaSheet.replace(/'/g, "''")}'!A:Z`,
    });

    const rows = (response.data.values || []) as unknown[][];

    return bacaTabel(rows, KOLOM_PESERTA, namaSheet)
      .map((row) => ({
        nama: teks(row.nama),
        instansi: teks(row.instansi),
        kegiatan: teks(row.kegiatan),
        sertifikat: teks(row.sertifikat),
        sheet: namaSheet,
      }))
      .filter((item) => item.nama);
  });
}

/** Mencari peserta berdasarkan potongan nama di dalam satu kegiatan. */
export async function searchCertificates(keyword: string, kode: string) {
  const kegiatan = await getDetailKegiatan(kode);
  if (!kegiatan) return [];

  const namaSheet = await cariSheetPeserta(kegiatan.kode);
  if (!namaSheet) return [];

  const keywordLower = keyword.toLowerCase().trim();
  const data = await loadPeserta(namaSheet);

  return data.filter((item) => item.nama.toLowerCase().includes(keywordLower));
}
