# Portal Kegiatan DTDP

Portal informasi dan arsip kegiatan Direktorat Teknologi dan Digitalisasi Pembelajaran, Lembaga Administrasi Negara (VPL, webinar, dan lainnya), termasuk pencarian sertifikat peserta. Data diambil dari Google Sheets.

## Fitur

- Daftar kegiatan aktif dengan pencarian, pagination, dan status otomatis (Akan Datang / Sedang Berlangsung / Selesai, berdasarkan WIB)
- Detail kegiatan: informasi, flyer, presensi, tautan Zoom/YouTube, virtual background, file pendukung
- Pencarian sertifikat peserta per kegiatan
- Popup Survei Kepuasan Masyarakat (SKM)

## Teknologi

- [Nuxt 4](https://nuxt.com) (Vue 3, SSR) dan Nitro server routes
- Google Sheets API (`@googleapis/sheets`, service account read-only)
- Deploy di Vercel (GitHub Auto Deploy)

## Struktur Project

```
app/
  app.vue                  Layout global (popup SKM, Vercel Analytics)
  pages/index.vue          Beranda: daftar, pencarian, pagination kegiatan
  pages/kegiatan/[kode].vue Detail kegiatan (tab info, sertifikat, presensi, siaran, files)
  components/              KegiatanCard, HotlineCard, SkmPopup
  utils/                   Status kegiatan (WIB), format tanggal/waktu, link Google Drive
server/
  api/kegiatan-list.get.ts   GET /api/kegiatan-list
  api/kegiatan-detail.get.ts GET /api/kegiatan-detail?kode=
  api/sertifikat.get.ts      GET /api/sertifikat?keyword=&kode=
  api/status.get.ts          GET /api/status (health check)
  middleware/legacy-redirect.ts  Redirect URL lama (/pages/kegiatan.html?kode=...)
  utils/                   Koneksi Google Sheets, cache 5 menit, query kegiatan & sertifikat
shared/types/              Tipe data yang dipakai app dan server
public/                    CSS dan gambar statis
test/                      Skrip load test k6
```

## Struktur Spreadsheet

Kolom dibaca **berdasarkan judul di baris pertama**, bukan posisinya. Kolom boleh digeser, disisipkan, atau ditambah. Judul tidak peka huruf besar/kecil.

**Sheet `Kegiatan`** (hanya baris berstatus `Aktif` yang tampil di beranda):

| Judul kolom | Wajib | Keterangan |
|---|---|---|
| Status | ya | `Aktif` tampil di beranda |
| Kode | ya | Sama dengan nama sheet peserta, mis. `VPL001` |
| Nama Kegiatan | ya | |
| Flyer | | Link Google Drive gambar |
| Tanggal | | Sel bertipe tanggal |
| Waktu Mulai / Waktu Selesai | | Sel bertipe jam (WIB) |
| Deskripsi | | |
| Zoom / Youtube | | Menu *Akses Streaming* tampil jika salah satu terisi |
| VB | | Virtual background; menu *Files* tampil jika VB atau Files terisi |
| Presensi | | Menu *Presensi* tampil selama kolom ini ada; kosong = presensi ditutup |
| Files | | Link folder file pendukung |

Tanggal dan jam dibaca sebagai nilai tanggal asli, bukan teks tampilannya, jadi format tampilan sel tidak berpengaruh.

**Sheet peserta**: satu sheet per kegiatan, **nama sheet = kode kegiatan**. Sheet lain (mis. `Master`) diabaikan.

| Judul kolom | Wajib |
|---|---|
| Nama Lengkap | ya |
| Sertifikat | ya (link sertifikat; kosong = "Masih Diproses") |
| Instansi | |
| Kegiatan | |

Jika kolom wajib tidak ditemukan, pesan errornya muncul di log Vercel (*Logs*), misalnya `Kolom wajib tidak ditemukan di sheet "Kegiatan": "Kode"`.

## Environment Variables

```
SPREADSHEET_ID=
GOOGLE_PROJECT_ID=
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
```

Untuk lokal, isi di `.env.local` (bisa ditarik dengan `vercel env pull .env.local`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev        # http://localhost:3000
```

Build produksi:

```bash
npm run build
npm run preview
```

## Load Test

```bash
k6 run test/stress.js
```

## Deployment

Push ke GitHub, Vercel otomatis build dengan preset Nuxt (`vercel.json`).
