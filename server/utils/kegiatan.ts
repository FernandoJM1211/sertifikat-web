import type { Kegiatan, KegiatanRingkas } from "#shared/types";

export const SHEET_KEGIATAN = "Kegiatan";

/** Judul kolom yang dikenali di sheet "Kegiatan" (huruf besar/kecil diabaikan). */
const KOLOM_KEGIATAN = {
  status: { judul: ["Status"], wajib: true },
  kode: { judul: ["Kode", "Kode Kegiatan"], wajib: true },
  nama: { judul: ["Nama Kegiatan", "Nama"], wajib: true },
  flyer: { judul: ["Flyer", "Poster"] },
  tanggal: { judul: ["Tanggal"] },
  waktu: { judul: ["Waktu Mulai", "Jam Mulai", "Waktu"] },
  waktuSelesai: { judul: ["Waktu Selesai", "Jam Selesai"] },
  deskripsi: { judul: ["Deskripsi"] },
  zoom: { judul: ["Zoom", "Link Zoom"] },
  youtube: { judul: ["Youtube", "Link Youtube"] },
  virtualBackground: { judul: ["VB", "Virtual Background"] },
  presensi: { judul: ["Presensi", "Link Presensi", "Daftar Hadir"] },
  files: { judul: ["Files", "File", "File Pendukung"] },
} satisfies Record<keyof Kegiatan, KolomSpec>;

/** Mengambil seluruh baris sheet "Kegiatan" (dengan cache). */
function loadKegiatan(): Promise<Kegiatan[]> {
  return denganCache(cache.kegiatan, async () => {
    const sheets = await getSheetsService();

    // Nilai mentah: tanggal/jam berupa angka serial, bukan teks tampilan sel.
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: `${SHEET_KEGIATAN}!A:Z`,
      valueRenderOption: "UNFORMATTED_VALUE",
      dateTimeRenderOption: "SERIAL_NUMBER",
    });

    const rows = (response.data.values || []) as unknown[][];

    return bacaTabel(rows, KOLOM_KEGIATAN, SHEET_KEGIATAN)
      .map(
        (row): Kegiatan => ({
          status: teks(row.status),
          kode: teks(row.kode),
          nama: teks(row.nama),
          flyer: teks(row.flyer),
          tanggal: tanggalDariSel(row.tanggal),
          waktu: waktuDariSel(row.waktu),
          waktuSelesai: waktuDariSel(row.waktuSelesai),
          deskripsi: teks(row.deskripsi),
          zoom: teksOpsional(row.zoom),
          youtube: teksOpsional(row.youtube),
          virtualBackground: teksOpsional(row.virtualBackground),
          presensi: teksOpsional(row.presensi),
          files: teksOpsional(row.files),
        }),
      )
      .filter((item) => item.kode);
  });
}

/** Kegiatan berstatus "aktif" untuk beranda, urutan terbaru lebih dulu. */
export async function getDaftarKegiatan(): Promise<KegiatanRingkas[]> {
  const data = await loadKegiatan();

  return data
    .filter((item) => item.status.toLowerCase() === "aktif")
    .reverse()
    .map((item) => ({
      kode: item.kode,
      nama: item.nama,
      flyer: item.flyer,
      tanggal: item.tanggal,
      waktu: item.waktu,
      waktuSelesai: item.waktuSelesai,
      status: item.status,
    }));
}

/** Detail satu kegiatan berdasarkan kode (tidak peka huruf besar/kecil). */
export async function getDetailKegiatan(kode: string) {
  const data = await loadKegiatan();
  const keyword = String(kode).trim().toUpperCase();

  return data.find((item) => item.kode.toUpperCase() === keyword);
}
