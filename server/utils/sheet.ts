/*
=====================================================
PEMBACAAN TABEL SPREADSHEET BERDASARKAN JUDUL KOLOM
Kolom dicari dari judulnya di baris pertama, bukan dari posisinya,
sehingga kolom boleh digeser, disisipkan, atau ditambah.
=====================================================
*/

export interface KolomSpec {
  /** Judul kolom yang dikenali; judul pertama dipakai di pesan error. */
  judul: string[];
  /** Jika kolom tidak ditemukan, pembacaan dihentikan dengan pesan jelas. */
  wajib?: boolean;
}

/** "  Nama   Kegiatan " -> "nama kegiatan" */
function normalisasiJudul(judul: unknown) {
  return String(judul ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Mengubah baris spreadsheet menjadi objek sesuai spesifikasi kolom.
 * Kolom yang tidak ada di sheet tidak dimasukkan ke objek (undefined),
 * kolom yang ada tetapi selnya kosong bernilai "".
 */
export function bacaTabel<K extends string>(
  rows: unknown[][],
  spec: Record<K, KolomSpec>,
  namaSheet: string,
) {
  const header = (rows[0] ?? []).map(normalisasiJudul);
  const posisi = {} as Record<K, number>;
  const hilang: string[] = [];

  for (const key in spec) {
    const { judul, wajib } = spec[key];
    const i = judul
      .map((j) => header.indexOf(normalisasiJudul(j)))
      .find((idx) => idx >= 0);

    posisi[key] = i ?? -1;

    if (posisi[key] < 0 && wajib) hilang.push(`"${judul[0]}"`);
  }

  if (hilang.length) {
    throw new Error(
      `Kolom wajib tidak ditemukan di sheet "${namaSheet}": ${hilang.join(", ")}. ` +
        "Periksa judul kolom di baris pertama.",
    );
  }

  return rows.slice(1).map((row) => {
    const item = {} as Partial<Record<K, unknown>>;

    for (const key in posisi) {
      if (posisi[key] >= 0) item[key] = row[posisi[key]] ?? "";
    }

    return item;
  });
}

/*
=====================================================
KONVERSI NILAI SEL
Sheet "Kegiatan" dibaca sebagai nilai mentah (UNFORMATTED_VALUE + SERIAL_NUMBER),
sehingga tanggal/jam tidak bergantung pada format tampilan sel.
=====================================================
*/

/** Hari ke-0 penanggalan serial Google Sheets. */
const EPOCH_SHEETS = Date.UTC(1899, 11, 30);
const SATU_HARI = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Nilai sel sebagai teks. */
export function teks(nilai: unknown) {
  return nilai === undefined || nilai === null ? "" : String(nilai).trim();
}

/** Teks, tetapi undefined dipertahankan (kolom tidak ada di sheet). */
export function teksOpsional(nilai: unknown) {
  return nilai === undefined ? undefined : teks(nilai);
}

/** Tanggal serial (mis. 46225) -> "22/07/2026". Teks dibiarkan apa adanya. */
export function tanggalDariSel(nilai: unknown) {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) return teks(nilai);

  const d = new Date(EPOCH_SHEETS + Math.floor(nilai) * SATU_HARI);

  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** Jam serial (mis. 0.375) -> "09:00". Teks dibiarkan apa adanya. */
export function waktuDariSel(nilai: unknown) {
  if (typeof nilai !== "number" || !Number.isFinite(nilai)) return teks(nilai);

  const menit = Math.round((nilai - Math.floor(nilai)) * 24 * 60) % (24 * 60);

  return `${pad(Math.floor(menit / 60))}:${pad(menit % 60)}`;
}
