# Karrim Munitound

Pemutar musik pribadi gratis berbasis React, Vite, dan TypeScript. Dengarkan musik Jamendo atau file audio lokal, buat playlist, dan simpan koleksi langsung di perangkat.

## Fitur

- Streaming musik Jamendo, pencarian lagu/artis/album, dan halaman detail.
- Upload file MP3, M4A, WAV, OGG, atau FLAC ke IndexedDB di perangkat.
- Player dengan antrean, lagu favorit, playlist, riwayat, lirik, dan visualizer.
- Progressive Web App (PWA) yang dapat dipasang dan membuka shell aplikasi saat offline.
- Preferensi pemutar dan koleksi disimpan secara lokal; tidak memerlukan backend.

## Menjalankan secara lokal

Persyaratan: Node.js dan npm.

1. Pasang dependensi:

   ```sh
   npm install
   ```

2. Salin `.env.example` sebagai `.env`, lalu isi client ID Jamendo:

   ```dotenv
   VITE_JAMENDO_CLIENT_ID=client_id_anda
   ```

   Dapatkan client ID melalui akun developer Jamendo. Nilai berawalan `VITE_` disertakan dalam aplikasi browser; jangan gunakan untuk menyimpan rahasia.

3. Jalankan server development:

   ```sh
   npm run dev
   ```

4. Periksa build produksi (termasuk pemeriksaan TypeScript):

   ```sh
   npm run build
   ```

File musik yang diunggah, playlist, dan pengaturan tersimpan pada browser dan perangkat saat ini; file tersebut tidak ikut di-deploy atau otomatis disinkronkan.

## Deploy ke Vercel

1. Impor repository project di Vercel.
2. Pilih preset **Vite**; perintah build `npm run build` dan output directory `dist`.
3. Tambahkan environment variable `VITE_JAMENDO_CLIENT_ID` di pengaturan project Vercel untuk environment yang digunakan.
4. Deploy. `vercel.json` mengarahkan rute aplikasi ke `index.html` agar tautan React Router berfungsi saat halaman dimuat ulang.

