# Desa Padaasih, tata letak situs pemerintah daerah

V3, 24 Desember 2026.

- **Acuan:** pin https://pin.it/7IgyBmxQa (situs Canaux et Forêts en Gâtinais). Yang diikuti: susunan, warna, bentuk, dan gaya huruf. Logo, foto, dan teksnya tidak dipakai.
- **Untuk siapa:** warga yang mengurus layanan, lalu pengunjung Tenjolaut.
- **Tindakan utama:** pilih "Saya warga" atau "Saya tamu", lalu ketuk ikon layanan. Jawabannya terbuka tepat di bawah ikon itu.
- **Warna:** biru tua `#324A85`, hijau `#4F9478`, kuning `#F8AE33`, kabut `#EDF3F1`, putih. Semua di `:root` pada `css/gaya.css`.
- **Huruf:** Elsie Black untuk judul, Poppins untuk teks.
- **Gerak:** menyesuaikan ritme menu, galeri dan penghitung dari [Sumedang Walkers](https://github.com/booiyk/sumedang-walkers) dengan tema sawah. Gerakan memakai CSS, Web Animations, dan guliran bawaan. Kurangi gerakan menghentikan parallax, pergeseran kamera, animasi angka, dan transisi tambahan.
- **Layanan:** tujuh panel informasi punya tautan sendiri. Saat pengunjung mengikuti saran, tombol kembali dapat membawa mereka ke bagian sebelumnya. Galeri kembali ke perhentian yang terakhir dilihat.
- **Peta:** jalan, bangunan, sungai, dan kontur asli dari OpenStreetMap/Overture dan Terrain Tiles. Batas desa tidak digambar karena datanya tidak tersedia. Letak kelima perhentian masih perkiraan. Bidikan bergeser sedikit mengikuti perhentian tanpa memisahkan titik dari gambar. Jalur 1 sampai 5 tetap terlihat utuh, dan peta kecil Jawa Barat berdiri di samping judul, tidak menindih peta. Di bawah 1100 px hanya nama perhentian yang aktif yang tampil.
- **Tanda tiga garis** di kepala halaman, kaki halaman, dan ikon tab hanya sementara, bukan logo resmi desa.

## Yang masih perlu diisi

Cara mengisinya ada di `README.md`.

- Nomor WhatsApp, jam layanan, dan tautan APBDes.
- Nama perangkat desa, supaya bisa dimuat di "Profil lengkap".
- Jadwal posyandu per dusun, kontak penjual UMKM yang disetujui, dan tahun data kependudukan. Konfirmasi penerimaan email dengan kantor desa sebelum peluncuran resmi.
- Letak perhentian: koordinat kelima titik, lalu hapus label "Letak perkiraan" di peta.
- Logo resmi dan foto asli desa: ganti berkas di `foto/`, lalu hapus label "Foto sementara" dan kreditnya.

## Sumber isi

- Alamat dan email kantor berasal dari [Direktori SKPD Pemkab Sumedang](https://www.sumedangkab.go.id/skpd). Pencantuman di direktori belum membuktikan bahwa kotak masuk dipantau.
- Visi, ringkasan misi, tujuan, serta akun Instagram dan Facebook berasal dari [profil Desa Padaasih di portal Pemkab](https://desapadaasih.sumedangkab.go.id/profil). Periode visi tidak dicantumkan. Konfirmasikan dengan perangkat desa sebelum menjadikannya visi periode baru.
- [SAKIP Desa Padaasih](https://e-officedesa.sumedangkab.go.id/dashboard_sakip/desa/476) digunakan untuk capaian kinerja. Dokumen anggaran dan realisasi perlu dikonfirmasi terpisah.
- Grafik lahan dihitung dari angka BPS yang sudah digunakan halaman. Pembagian 415, 302, dan 214 hektare dari total 931 hektare dibulatkan ke satu desimal.

- Kepala desa: [Sumedang Tandang, 11 November 2026](https://sumedangtandang.com/warta/hasil-pilkades-padaasih-wiyatno-menang). Pelantikan 5 Desember 2026: [Radar Sumedang](https://www.radarsumedang.id/2026/12/05/93-kepala-desa-dilantik-harapan-baru-untuk-kesejahteraan-masyarakat-desa/), yang menyebut 93 desa tanpa daftar namanya.
- Penduduk: [Pemkab Sumedang](https://e-officedesa.sumedangkab.go.id/dashboard_simpatik/kecamatan/50), tanpa tahun. Luas lahan dan batas desa: BPS, Conggeang dalam Angka 2014.
- Syarat KTP, KK, dan akta: [Disdukcapil Sumedang](https://disdukcapil.sumedangkab.go.id/produk/headlayanan). Informasi KTP juga mengacu pada [syarat KTP-el](https://disdukcapil.sumedangkab.go.id/produk/detaillayanan/112). Pengunjung diminta mengonfirmasi syarat surat desa dan jam layanan kepada petugas.
- Pasir Putih: [Pemkab Sumedang, Maret 2020](https://sumedangkab.go.id/berita/detail/pasir-putih-tenjolaut-cocok-jadi-objek-wisata). Cerita lain di jalur: detikJabar, November dan Desember 2023.
