# Desa Padaasih, tata letak situs pemerintah daerah

Revisi keempat, 24 Desember 2026.

- **Acuan:** pin https://pin.it/7IgyBmxQa (situs Canaux et Forêts en Gâtinais). Yang diikuti: susunan, warna, bentuk, dan gaya huruf. Logo, foto, dan teksnya tidak dipakai.
- **Untuk siapa:** warga yang mengurus layanan, lalu pengunjung Tenjolaut.
- **Tindakan utama:** pilih "Saya warga" atau "Saya tamu", lalu ketuk ikon layanan.
- **Warna:** biru tua `#324A85`, hijau `#4F9478`, kuning `#F8AE33`, kabut `#EDF3F1`, putih. Semua di `:root` pada `css/gaya.css`.
- **Huruf:** Elsie Black untuk judul, Poppins untuk teks.
- **Gerak:** huruf judul tumbuh mengikuti scroll; garis rute di peta mengikuti geseran kartu. Diam di mode "Kurangi gerakan".
- **Peta:** jalan, bangunan, sungai, dan kontur asli dari OpenStreetMap/Overture dan Terrain Tiles. Batas desa tidak digambar karena datanya tidak tersedia. Letak kelima perhentian masih perkiraan.
- **Tanda tiga garis** di kepala dan kaki halaman hanya sementara, bukan logo resmi desa.

## Yang masih perlu diisi

- Nomor WhatsApp: isi `WA` di baris pertama `js/situs.js` (format 628...). Tombol "Salin pesan" otomatis menjadi "Kirim lewat WhatsApp".
- Jam layanan dan tautan APBDes: bagian kaki di `index.html`.
- Letak perhentian: koordinat kelima titik, lalu hapus label "Letak perhentian masih perkiraan".
- Logo resmi dan foto asli desa: ganti berkas di `foto/`, lalu hapus label "Foto sementara" dan kreditnya.
