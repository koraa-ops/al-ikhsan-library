# Lentera Ilmu — Perpustakaan Digital MTs Al Ikhsan Beji

Platform perpustakaan digital milik **MTs Al Ikhsan Beji** berbasis **Next.js (App Router) + TypeScript + Tailwind CSS + Firebase (Firestore & Auth)**.

## Fitur Utama

- **Ringkasan Perpustakaan (`/`)**: Statistik koleksi, anggota aktif, peminjaman berjalan, dan keterlambatan.
- **Sirkulasi & Scan Barcode NIS / ISBN (`/sirkulasi`)**:
  - Mendukung **USB/Bluetooth Barcode Scanner** dan **Kamera Laptop/HP**.
  - Peminjaman & pengembalian cepat dengan update stok atomik (`runTransaction`), perpanjangan jatuh tempo, batas maksimal buku per siswa, status pembayaran denda, serta Export Excel laporan sirkulasi.
- **Katalog Buku (`/buku`)**: CRUD buku, upload/URL sampul buku (kompresi otomatis), Import Excel katalog buku, dan Export Excel.
- **Data Siswa (`/siswa`)**: Input satuan, banyak sekaligus (copy-paste Excel), Import Excel (`NIS`, `Nama`, `Kelas`), Kartu Anggota Barcode CODE128, serta Kenaikan Kelas & Kelulusan Massal.
- **OPAC Katalog Siswa (`/katalog`)**: Halaman pencarian buku publik tanpa login petugas untuk mengecek ketersediaan dan kode rak.
- **Laporan & Statistik (`/laporan`)**: Grafik tren peminjaman 6 bulan, Top 5 buku terpopuler, Top 5 siswa teraktif, rekap denda, cetak laporan berkop resmi, dan Export Excel multi-sheet.
- **Pengaturan Perpustakaan (`/pengaturan`)**: Identitas perpustakaan & madrasah, unggah logo MTs, tarif denda per hari, batas maksimal buku, dan durasi pinjam default.

## Menjalankan Secara Lokal

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env.local` dan isi konfigurasi Firebase Web App Anda *(opsional — jika kosong, aplikasi otomatis berjalan dalam Mode Demo Lokal)*.
3. Jalankan server:
   ```bash
   npm run dev
   ```
   Untuk kecepatan produksi:
   ```bash
   npm run build
   npm run start
   ```
