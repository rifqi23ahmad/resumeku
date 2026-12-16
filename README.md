# resumeku.cv

Pembuat CV gratis berbahasa Indonesia. Semua berjalan di browser: tanpa server, tanpa akun, tanpa pelacakan. Data pengguna hanya tersimpan di `localStorage` perangkat mereka.

Situs: <https://resumeku.cv/>

## Struktur

```
index.html            halaman utama (form + pratinjau A4 + FAQ)
privasi.html           kebijakan privasi
404.html               halaman tidak ditemukan
styles.css             seluruh gaya, termasuk aturan cetak A4
assets/                favicon, ikon PWA, gambar OG, legal.css
js/main.js             titik masuk: menyambung storage, form, pratinjau, ekspor
  core/dom.js          esc(), createElement(), byId()
  core/storage.js      repositori localStorage yang tahan mode privat & kuota penuh
  domain/format.js     label bulan Indonesia, rentang tanggal, "Sekarang"
  domain/resume.js     normalisasi data, pengurutan, render HTML CV
  domain/templates.js  daftar template + alias lama
  io/export-html.js    berkas HTML mandiri siap arsip
  ui/                  entry-list, form-view, preview-view, status-view
  data/sample.js       contoh isian
scripts/check.mjs      pemeriksa statis (SEO, a11y, CSP, impor modul)
tests/                 test domain, render, dan storage (node:test)
sw.js                  service worker: offline-first setelah kunjungan pertama
```

## Perintah

```bash
npm run lint     # cek statis: meta, heading, CSP, tautan modul, precache
npm test         # 22 test: escaping XSS, data rusak, storage bermasalah
npm run verify   # keduanya
python3 -m http.server 8791   # jalankan lokal
```

CI menjalankan ketiga langkah di `.github/workflows/verify.yml` pada setiap push ke `master`.

## Menambah template

1. Tambah entri di `js/domain/templates.js` (`id`, `label`, `summary`, `bullets`, `shell`).
2. Tambah aturan `.tpl-<id>` di `styles.css` (termasuk penyesuaian `@media print`).
3. Perbarui pilihan template di `index.html` dan daftar `PRECACHE` di `sw.js` bila ada berkas baru.
4. `npm run verify`, lalu cek hasil cetak: `Ctrl/Cmd + P`, pilih A4, harus tetap satu halaman tanpa elemen situs ikut tercetak.

## Catatan penting

- Kunci penyimpanan `resumeku.cv.v1` tidak boleh berubah. Data lama harus tetap terbaca; template usang dipetakan lewat `LEGACY_ALIASES` (`klasik` menjadi `harvard`).
- Semua teks pengguna di-escape sebelum masuk HTML (`esc()`); jangan menyisipkan HTML mentah dari input.
- Jangan menambah skrip pihak ketiga. CSP di setiap halaman hanya mengizinkan sumber dari origin sendiri.
- Setiap perubahan berkas inti menaikkan `CACHE_NAME` di `sw.js` agar pengguna tidak tertahan versi lama.

## Lisensi

Kode milik penerbit situs. Template mengikuti gaya CV Harvard, Modern, dan Minimalis; tidak ada aset pihak ketiga.
