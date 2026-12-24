# Desa Padaasih · V3

Konsep situs Desa Padaasih, Conggeang, Sumedang. Status konsep harus tetap terlihat sampai ada persetujuan desa. Versi ini menyediakan informasi dan membantu menyusun pesan. Pengajuan surat, pendaftaran usaha, dan aduan belum diproses di server desa.

## Perubahan sampai V3

- **V1.1** memperbaiki riwayat navigasi, pengembalian fokus, menu kecil, dan area sentuh pada tautan direktori.
- **V1.2** menambahkan saran pencarian dan istilah sehari-hari. Ketik “jadwal posyandu Pendeuy” untuk menyiapkan pertanyaan sesuai dusun. Hasil pencarian mengarah ke informasi atau kontak yang relevan, termasuk ketika jadwal belum diumumkan.
- **V2** memperbarui beranda, menandai bagian aktif, menampilkan posisi kartu, dan menambahkan grafik lahan yang dapat dipilih.
- **V3** menambahkan gerak mengikuti guliran, transisi menu, animasi statistik, dan pembesaran foto. Pengaturan “Kurangi gerakan” pada perangkat mematikan efek gerak tambahan.

## Menjalankan situs

Buka `index.html` di peramban. Untuk menguji penyalinan tautan, jalankan `python3 -m http.server 8080 --bind 127.0.0.1` lalu kunjungi `http://127.0.0.1:8080/`. Tautan lokal tidak bisa dipakai penerima di perangkat lain. Tombol salin tautan disembunyikan jika halaman dibuka sebagai berkas lokal.

Halaman memakai HTML, CSS, dan JavaScript biasa. Tidak ada proses build atau basis data. Alur GitHub Pages yang sudah ada menerbitkan perubahan di `main` ke https://booiyk.github.io/desa-padaasih/. Periksa pratinjau sebelum menggabungkan perubahan. Jika alamat berubah, sesuaikan URL absolut di `index.html` dan elemen `base` di `404.html`.

## Memperbarui isi

Gunakan data yang sudah dikonfirmasi perangkat desa. Di `index.html`, pertahankan atribut id dan ganti isi elemen yang sesuai.

| Informasi | Lokasi dan cara mengedit |
| --- | --- |
| WhatsApp kantor | Ganti teks dalam `dd#nomor` dengan nomor resmi Indonesia berawalan 08 atau +628. Setelah format valid, tombol pesan membuka WhatsApp. Validasi format tidak memastikan kepemilikan nomor. |
| Jam layanan | Ganti seluruh isi `dd#jam`, termasuk tautan, dengan teks hari dan jam. Panduan warga ikut diperbarui. |
| APBDes | Ganti tautan di `dd#apbdes` dengan tautan HTTPS dokumen resmi. Cantumkan tahun pada judul tautan. Tautan yang sama tampil di Anggaran desa. SAKIP menampilkan capaian kinerja. |
| Posyandu | Isi `#jadwal-posyandu` dengan jadwal terkonfirmasi, tanggal, dusun, lokasi, dan sumber. Perbarui bila sesi lewat. |
| Akun desa | Cocokkan dengan direktori Pemkab. Jika berubah, perbarui semua kemunculan alamat dan tautan, termasuk `#surel`. |
| Kabar | Salin satu `li.kabar` dan perbarui tautan, foto, judul, dan tanggal. |
| Agenda | Salin satu `li.acara` tanpa id baru. Ubah `time[datetime]` ke YYYY-MM-DD dan tanggal tampilannya. Hapus `data-tiap-tahun` untuk acara sekali jalan. Situs memakai tanggal WIB. |
| Foto dan logo | Ganti aset, teks alternatif, keterangan, dan kredit sesuai izin. Pertahankan penanda sementara selama masih memakai ilustrasi. |
| Lokasi wisata | Periksa koordinat di lapangan. Sesuaikan peta, garis SVG, posisi nomor, dan data x/y kartu secara bersamaan. |

## Tautan dan fitur

- Layanan bisa dibuka langsung melalui `#layanan-surat`, `#layanan-ktp-kk-akta`, `#layanan-bansos`, `#layanan-posyandu`, `#layanan-aduan`, `#layanan-anggaran`, dan `#layanan-kkn`. Tombol salin menggunakan URL situs tanpa parameter pencarian.
- Gunakan `#agenda` untuk kalender, `#berita` untuk berita, `#profil-lengkap` untuk rincian desa, atau `#panduan` untuk pertanyaan umum. Peta menggunakan `#perhentian-1` sampai `#perhentian-5`. Galeri menggunakan `#foto-1` sampai `#foto-5`.
- Pilih saran pencarian dengan sentuhan atau panah atas dan bawah lalu Enter. Escape menutup saran. Pada galeri, gunakan tombol Perbesar, ketuk dua kali, atau jepit dua jari. Gunakan + dan − untuk mengubah skala dan tombol panah untuk menggeser gambar. Tekan Escape untuk kembali ke kartu terakhir.
- Pencarian memprioritaskan kata utuh, lalu awalan, lalu kesalahan satu huruf pada kata panjang. Perbarui kata kunci setiap layanan di `data-kata` dan padanan bersama di `js/situs.js`.
- Menekan tautan contoh pesan ketika sudah ada tulisan akan menawarkan pilihan mengganti atau mempertahankan draf. Pengunjung harus mengirim sendiri dari aplikasi terkait. Jangan menyertakan data pribadi.

## Pengujian

Pasang Playwright untuk pengujian lokal dengan `npm install --no-save --package-lock=false playwright` dan `npx playwright install chromium`. Jalankan `node tests/cek.cjs`. Jika Chromium sudah tersedia, atur variabel lingkungan `CHROME_BIN` ke berkas executable. Tes memakai server sementara di 127.0.0.1 dan tidak mengirim pesan ke luar.

Skenario mencakup 38 pencarian pada lebar 320, 360, 390, 768, 1024, dan 1366 piksel, navigasi, pilihan dusun, draf, filter, grafik, peta, serta pengembalian fokus galeri. Untuk pemeriksaan cepat gunakan `CEPAT=1 node tests/cek.cjs`. Skenario menguji kondisi awal tanpa nomor WhatsApp dan tanpa dokumen APBDes. Sesuaikan ekspektasi kontak bila keduanya telah diisi.

Periksa kontak dan status data di `DESAIN.md` sebelum merilis versi resmi. Lisensi font dan ikon berada di `font/`. Kredit foto dan peta tersedia di halaman.
