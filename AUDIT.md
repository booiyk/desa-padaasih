# Pemeriksaan V60

- Sepuluh uji API lulus, termasuk penolakan foto untuk layanan selain aduan, pembatasan antrean aktif, akses pemilik, petugas, tamu dan akun warga lain, serta pemulihan cadangan saat PGlite berjalan.
- Regresi Chromium mencakup enam lebar untuk pencarian dan navigasi, dua sesi tiket, antrean kunjungan, foto, filter wilayah, preferensi suara, mode lansia, unduhan dan panduan offline. Pemeriksaan halaman publik mendeteksi tidak ada luapan pada kontrol yang diuji di 11 lebar layar dengan skala 100%, 130% dan 160%.
- Pemindaian axe pada 17 tampilan pratinjau per tema tidak melaporkan pelanggaran pada pemeriksaan akhir. Tetap perlu uji TalkBack, mikrofon, izin notifikasi dan peninjauan bahasa Sunda bersama warga.
- 100 permintaan daftar oleh 10 klien lokal tidak menerima data akun, tiket, audit atau editorial privat. Uji ini tidak mengukur kapasitas layanan produksi. Audit paket publik memeriksa 45 berkas.
- Data operasional resmi, batas administrasi, konfigurasi server produksi dan integrasi pesan eksternal belum diverifikasi. Tidak ada perubahan pada database toko.

# Pemeriksaan V45

26 Desember 2026 WIB. Uji pada Chromium dengan data contoh.

- Halaman publik diuji pada 11 lebar antara 320 dan 1366 piksel, masing-masing dengan pengaturan 100%, 130% dan 160%. Tidak ditemukan luapan horizontal halaman atau tombol yang diperiksa.
- Uji V45 mencakup penyimpanan preferensi, daftar, draf sementara, unduhan dan pencarian. Uji terpisah membuka peta usaha dan menggunakan simulasi untuk panggilan pengenal suara serta pembaca teks. Mikrofon dan suara fisik belum diuji.
- Pemindaian axe pada 17 tampilan pratinjau dengan pengaturan awal tidak melaporkan pelanggaran. Perlu uji langsung dengan warga lansia, pembaca layar dan perangkat berbeda.
- Audit distribusi publik meliputi 45 berkas. Sembilan uji API lulus. Belum ada aktivasi layanan produksi desa.

# Hasil uji V35 lokal

26 Desember 2026 WIB · Basis main bdab856. Gunakan data contoh.

- Sembilan uji API lulus. Pengujian mencakup pemisahan draf, publikasi, validasi jumlah warga, surat dan pemberitahuan.
- PostgreSQL lokal melalui TCP berhasil diuji dengan peran backend terbatas. Konfigurasi koneksi terkelola yang tidak lengkap ditolak. Koneksi cloud belum diuji.
- Dua sesi Chromium terpisah berhasil menerima pembaruan tiket setelah login. Pengujian juga mencakup profil dusun, statistik dan editor.
- Pencarian dan navigasi diuji pada enam lebar layar dari 320 hingga 1366 piksel. Pemindaian axe pada 17 tampilan tidak melaporkan pelanggaran. Pengujian manual pembaca layar dan perangkat fisik masih diperlukan.
- Audit paket publik memeriksa 48 berkas. Distribusikan hanya aset publik untuk hosting statis.

Belum ada uji beban produksi, validasi resmi dari desa, pengiriman eksternal, atau pengesahan surat. Hasil berikut merupakan catatan versi terdahulu.

# Hasil uji lokal Desa Padaasih V25

26 Desember 2026 WIB · Basis GitHub 54a7b77 · Keputusan sementara **layak untuk uji lokal dengan data contoh**.

## Bukti pengujian

| Pemeriksaan | Hasil |
| --- | --- |
| Server dan PostgreSQL embedded | 7 pengujian Node lulus, termasuk akses antarwarga, pencabutan akses, penolakan OTP berulang, foto draf, survei sekali per tiket, validasi rekap, cadangan terenkripsi dan pemulihan. |
| PostgreSQL terpisah | Klaster lokal sementara berhasil menjalankan migrasi baru, membuat akun, menyimpan dan membaca tiket. Uji ini tidak mencakup Supabase Auth, Storage atau koneksi cloud. |
| Antarmuka umum | 38 pencarian dan alur navigasi lulus pada lebar 320, 360, 390, 768, 1024 dan 1366 piksel di Chromium. |
| Fitur V25 | Uji HTML mandiri di Chromium mencakup daftar belanja, angka rekap, diagram lokasi, urutan koordinat hasil ekspor, pengunduhan CSV dan ICS serta progres anggaran. Pemeriksaan lebar dialog pada 320, 390, 768 dan 1366 piksel lulus. |
| Aksesibilitas | Pemeriksaan otomatis axe pada 15 tampilan dalam simulasi 390 piksel. Penanda bernomor diperbaiki agar label memuat angka terlihat. Tidak ada pelanggaran tersisa dalam aturan yang diuji. Uji pembaca layar manual masih diperlukan. |
| Rilis | 48 berkas statis lolos audit daftar aset dan checksum. Pengujian PWA membuka panduan tanpa jaringan dan memastikan cache aplikasi tidak memuat rute API. |

## Syarat sebelum menerima data sungguhan

- Pemerintah desa memverifikasi data, hak foto, koordinat, nomor layanan, jam buka, dokumen anggaran, terjemahan dan tata cara pengesahan surat. Material contoh tetap diberi penanda.
- Tentukan lingkungan backend terpisah, autentikasi resmi, pengelolaan rahasia dan pemulihan faktor kedua. Server lokal hanya mendengarkan loopback. Jangan mengarahkannya ke internet secara langsung.
- Tetapkan hak akses minimum, kebijakan retensi, persetujuan pemilik informasi serta prosedur pemulihan bencana. Operator masih perlu mengatur jadwal cadangan ketika server terus menyala.
- Lakukan pengujian aksesibilitas manual, perangkat nyata, Safari, jaringan lambat dan beban. Daftar tiket masih diambil sekaligus sesuai hak akun. Uji paginasi server sebelum penggunaan skala besar.
- Verifikasi layanan notifikasi eksternal bila digunakan. Saat ini pengingat memakai kalender impor dan pemberitahuan saat tab aktif. Tidak ada pesan yang dikirim otomatis ke pihak lain.
- Setelah ada izin rilis, periksa kembali lingkungan produksi, HTTPS, migrasi, pemantauan, rollback dan pengujian pascarilis. Versi ini tidak mengubah GitHub atau situs publik.
