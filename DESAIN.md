# Desa Padaasih, tata letak situs pemerintah daerah

Revisi kelima, 24 Desember 2026.

- **Acuan:** pin https://pin.it/7IgyBmxQa (situs Canaux et Forêts en Gâtinais). Yang diikuti: susunan, warna, bentuk, dan gaya huruf. Logo, foto, dan teksnya tidak dipakai.
- **Untuk siapa:** warga yang mengurus layanan, lalu pengunjung Tenjolaut.
- **Tindakan utama:** pilih "Saya warga" atau "Saya tamu", lalu ketuk ikon layanan. Jawabannya terbuka tepat di bawah ikon itu.
- **Warna:** biru tua `#324A85`, hijau `#4F9478`, kuning `#F8AE33`, kabut `#EDF3F1`, putih. Semua di `:root` pada `css/gaya.css`.
- **Huruf:** Elsie Black untuk judul, Poppins untuk teks.
- **Gerak:** huruf judul tumbuh mengikuti scroll; garis rute di peta mengikuti geseran kartu. Diam di mode "Kurangi gerakan".
- **Peta:** jalan, bangunan, sungai, dan kontur asli dari OpenStreetMap/Overture dan Terrain Tiles. Batas desa tidak digambar karena datanya tidak tersedia. Letak kelima perhentian masih perkiraan. Bidikannya tetap: jalur 1 sampai 5 selalu terlihat utuh, dan peta kecil Jawa Barat berdiri di samping judul, tidak menindih peta. Di bawah 1100 px hanya nama perhentian yang aktif yang tampil.
- **Tanda tiga garis** di kepala halaman, kaki halaman, dan ikon tab hanya sementara, bukan logo resmi desa.

## Yang masih perlu diisi

Cara mengisinya ada di `README.md`.

- Nomor WhatsApp, jam layanan, dan tautan APBDes.
- Nama perangkat desa, supaya bisa dimuat di "Profil lengkap".
- Email kantor: data Podes 2020 mencantumkan padaasihdesa@yahoo.com. Belum ditampilkan karena belum tentu masih aktif.
- Letak perhentian: koordinat kelima titik, lalu hapus label "Letak perkiraan" di peta.
- Logo resmi dan foto asli desa: ganti berkas di `foto/`, lalu hapus label "Foto sementara" dan kreditnya.

## Sumber isi

- Kepala desa: [Sumedang Tandang, 11 November 2026](https://sumedangtandang.com/warta/hasil-pilkades-padaasih-wiyatno-menang). Pelantikan 5 Desember 2026: [Radar Sumedang](https://www.radarsumedang.id/2026/12/05/93-kepala-desa-dilantik-harapan-baru-untuk-kesejahteraan-masyarakat-desa/), yang menyebut 93 desa tanpa daftar namanya.
- Penduduk: [Pemkab Sumedang](https://e-officedesa.sumedangkab.go.id/dashboard_simpatik/kecamatan/50), tanpa tahun. Luas lahan dan batas desa: BPS, Conggeang dalam Angka 2014.
- Syarat KTP, KK, dan akta: [Disdukcapil Sumedang](https://www.disdukcapil.sumedangkab.go.id/produk/headlayanan). Syarat surat desa ditulis "umumnya" karena ketentuan Desa Padaasih belum ditemukan.
- Pasir Putih: [Pemkab Sumedang, Maret 2020](https://sumedangkab.go.id/berita/detail/pasir-putih-tenjolaut-cocok-jadi-objek-wisata). Cerita lain di jalur: detikJabar, November dan Desember 2023.
