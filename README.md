# Desa Padaasih · V60

**[Buka situs Desa Padaasih](https://booiyk.github.io/desa-padaasih/)** · [Ruang warga](https://booiyk.github.io/desa-padaasih/#ruang) · [Hasil audit](AUDIT.md)

GitHub Pages menyediakan panduan publik. Untuk mencoba akun, tiket dan dasbor petugas, gunakan server lokal sesuai petunjuk di bawah.

Konsep situs Desa Padaasih, Conggeang, Sumedang. Status konsep harus tetap terlihat sampai ada persetujuan desa. Versi ini menyediakan informasi dan membantu menyusun pesan. Pengajuan surat, pendaftaran usaha, dan aduan belum diproses di server desa.

## V46–V60

- V46–50. Pintasan HP berikon, tema gelap dengan palet khusus, empat layanan pilihan untuk lansia, kecepatan suara dan perluasan bahasa Sunda pada panduan serta formulir. Pilihan bahasa disimpan di browser. Foto dan font memakai cache versi aktif.
- V51–54. Dasbor petugas merangkum layanan aktif. Riwayat surat latihan dapat diunduh. Foto aduan JPEG, PNG atau WebP hingga 6 MB diperkecil di browser dan diproses ulang di server lokal. Hanya pengaju dan petugas yang berhak bisa membuka foto. Gunakan data contoh. Antrean loket berupa nomor urut latihan yang terus meningkat. Satu nomor aktif per akun, termasuk tiket yang perlu diperbaiki. Untuk mengambil nomor, masuk lalu buka Semua menu → Loket kunjungan dan kirim permohonan latihan.
- V55. Pada server lokal, pengguna dapat mengizinkan notifikasi browser dari menu Notifikasi. Tab harus tetap terbuka di latar. Pemberitahuan bersifat umum dan bergantung pada dukungan perangkat. Belum ada pengiriman WhatsApp atau SMS.
- V56–58. Perbandingan persentase realisasi dengan pagu, filter dusun di peta, serta unduhan daftar belanja dengan kontak dan subtotal per produk. Isi bergantung pada data yang diterbitkan. Tidak ada transaksi, batas RT/RW resmi atau angka anggaran buatan.
- V59–60. Untuk basis data lama, cadangkan terlebih dahulu. Server lokal menerapkan migrasi loket saat dibuka. Basis data terkelola memerlukan migrasi manual. Cadangan terjadwal hanya untuk PGlite dengan opsi di bawah. Jalankan `node tests/load60.mjs` untuk memeriksa respons pengunjung pada server sementara.

GitHub Pages menampilkan panduan statis. Untuk mencoba alur akun dan otorisasi jalankan server lokal. Berkas HTML mandiri menyimulasikan peran tanpa jaminan kerahasiaan.

## V36–V45 · Membaca dan mengurus layanan

- V36–37. Di bawah layanan utama, pilih Mode lansia untuk ukuran 130%, kontras tinggi dan gerakan terbatas. Tombol A− dan A+ mengatur ukuran antara 100% dan 160%. Atur bacaan membuka tema, pilihan gerakan dan tombol reset. Preferensi disimpan di browser jika penyimpanan diizinkan.
- V38–39. Di HP, gunakan pintasan Beranda, Layanan, Cari dan Kontak. Pintasan disembunyikan saat dialog atau keyboard isian aktif dan pada layar pendek.
- V40. Pilih layanan, jelaskan kebutuhan, lalu periksa isi draf. Menyimpan otomatis bersifat pilihan dan memakai sessionStorage per akun serta jenis alur awal. Hapus centang untuk menghapus draf tersebut. Hindari data pribadi dan perangkat bersama. Browser dapat memulihkan tab setelah ditutup.
- V41–42. Pilih Atur bacaan lalu pilih bagian dan tekan Bacakan. Pencarian suara ada di Cari di situs jika didukung browser. Hasil bergantung pada izin, bahasa, jaringan dan perangkat. Pengenalan suara dapat menggunakan layanan penyedia browser.
- V43–44. Lihat daftar di Kabar terbaru dan Buatan warga, buka Peta usaha dari direktori, atau gunakan Pusat unduhan untuk panduan dan contoh. Halaman publik hanya menyiapkan draf. Pengiriman, tiket, jam layanan, kontak darurat dan koordinat memerlukan layanan atau data desa yang terverifikasi.
- V45. Setelah npm ci, buat pratinjau dengan `python3 server/preview.py`. Jalankan `npm test` dan `npm run test:ui` dengan Chromium tersedia. Uji V45 menggunakan berkas mandiri di dist.

## Perubahan V26–V35

Tautan di atas membuka versi publik V60. Fitur akun dan tiket memerlukan server terpisah. Jalankan npm ci lalu ikuti petunjuk server lokal untuk mencoba V35. Gunakan data fiktif.

| Versi | Yang bisa dicoba |
| --- | --- |
| V26–27 | Migrasi, indeks, hak peran terbatas dan pemisahan draf dari teks publik |
| V28 | Admin → Sunting halaman → pilih teks → simpan draf → terbitkan atau tarik. Foto dan susunan halaman tetap di kode. |
| V29 | Pilih jenis surat, baca persyaratan lalu uji alur petugas dan cetak simulasi |
| V30 | Buka dua sesi warga dan petugas untuk melihat perubahan tiket melalui EventSource dengan pemeriksaan berkala sebagai cadangan |
| V31 | Periksa kesesuaian total kelompok usia, pendidikan dan pekerjaan |
| V32 | Profil tiga dusun, filter fasilitas, perbesaran dan ekspor GeoJSON. Titik bersifat ilustratif. |
| V33–34 | Ilustrasi beranda, pilihan gerakan terbatas dari perangkat, metadata terstruktur dan cache offline |
| V35 | npm test dan npm run test:ui untuk regresi, lalu audit paket publik |

### Koneksi terkelola yang belum diaktifkan

Mode bawaan tetap lokal. Untuk pengujian mendatang pada proyek khusus desa, operator harus meninjau dan menerapkan migrasi berurutan lalu server/provision.sql, menyediakan admin dengan hash yang sesuai aplikasi dan memberi LOGIN serta kata sandi unik pada peran padaasih_backend. Simpan rahasia hanya di lingkungan server. Gunakan PA_DB_MODE=supabase, PA_SUPABASE_DB_HOST dan PA_SUPABASE_CONFIRM berisi nama host langsung yang sama, PA_SUPABASE_DB_PASSWORD serta PA_SUPABASE_CA berisi sertifikat CA PEM. Kosongkan PA_PG_PORT. Mode ini memakai PostgreSQL langsung dengan TLS dan autentikasi aplikasi sendiri. Server tetap terikat ke loopback. Jangan gunakan proyek toko.

## Mulai dari V25

Klik **Ruang warga → Semua menu**. Untuk tur tanpa akun buka berkas HTML mandiri. Coba sebagai admin, pilih Kelola isi dan buat terbitan dengan data fiktif. Klik Terbitkan untuk melihat hasil di halaman publik simulasi. Semua perubahan HTML mandiri hilang setelah muat ulang. Server lokal mempertahankan perubahan dan memisahkan akun.

| Tahap | Cara mencoba |
| --- | --- |
| V18 | Coba pintasan pencarian, notifikasi, penduduk dan peta. Gunakan pengaturan gerak terbatas pada perangkat untuk menonaktifkan transisi. |
| V19 | Pilih Dasbor petugas. Waktu penyelesaian dihitung dari pembuatan sampai status selesai. CSV berisi jumlah tiket harian tujuh hari WIB. Pemohon dapat memberi satu penilaian untuk setiap tiket selesai. |
| V20 | Buka Penduduk → Input rekap. Pilih satu dusun, tanggal, tautan sumber dan ketiga jumlah. Satu rekap per dusun per tanggal dapat terbit. Rekap parsial hanya menjumlahkan dusun yang melapor. Data ini tidak membutuhkan identitas warga. |
| V21 | Di Kelola isi, masukkan koordinat lintang dan bujur WGS84 untuk Wisata, UMKM, Pembangunan atau Data desa khusus fasilitas. Peta desa menampilkan sebaran titik dengan utara di atas. GeoJSON memakai urutan bujur lalu lintang. Tautan OpenStreetMap perlu internet. Ilustrasi lima perhentian terpisah dari koordinat petugas. |
| V22 | Saring produk, urutkan harga dan tambah ke daftar belanja. Kuantitas maksimum 99 per produk. Subtotal mengecualikan produk tanpa harga. Daftar bersifat sementara. Konfirmasi stok, pembayaran dan penyerahan langsung ke penjual. |
| V23 | Masukkan tanggal, pagu dan realisasi dalam rupiah penuh. Untuk proyek, masukkan juga kemajuan fisik 0–100. Subtotal hanya menjumlahkan kolom angka terstruktur pada tahun dan kelompok yang dipilih. Perbarui entri lama agar masuk perhitungan. |
| V24 | Buka Notifikasi atau filter agenda di Papan desa. Impor berkas ICS agar kalender perangkat dapat memberi pengingat H-1. Kalender harus mendukung alarm. Notifikasi tiket di aplikasi memerlukan server lokal dan tab aktif. |
| V25 | Mode Hemat data melewatkan foto unggahan di daftar. Gambar statis bawaan tetap termasuk cache offline. API daftar mengambil metadata foto dan browser meminta gambar secara terpisah sesuai hak akses. |

### Persiapan V26 dan audit V27

V26 diuji pada PGlite dan PostgreSQL lokal. Aktifkan pencadangan otomatis saat memulai server dengan PA_DAILY_BACKUP=1 dan PA_BACKUP_KEY minimal 16 karakter. Berlaku untuk PGlite yang sudah diinisialisasi. Satu berkas per tanggal WIB tersimpan di snapshots dalam direktori basis data aktif. Sejak V60, saat server berjalan, ia memeriksa kebutuhan cadangan setiap jam. Salin cadangan ke penyimpanan terpisah dan uji pemulihan. Simpan kunci di luar proyek.

V27 mencakup pemeriksaan lokal. Jalankan npm run release lalu node server/audit.mjs diikuti jalur direktori yang dicetak. Skrip memeriksa daftar berkas publik, checksum, sitemap, canonical, metadata, ikon dan lingkup cache. Rincian hasil serta batas pengujian tercatat di AUDIT.md.

## Server lokal dan akun

Untuk pratinjau HP, buka Padaasih-V60.html di browser. Tombol Basa Sunda di Ruang warga mengganti navigasi dan sebagian label layanan. Pilih Semua menu lalu Coba sebagai admin untuk menguji unggahan. Simulasi tidak menyimpan akun dan tidak meminta kode autentikasi.

### Layanan pada server lokal

1. Jalankan server sesuai petunjuk instalasi di bawah. Gunakan nama samaran dan konten uji.
2. Setelah masuk, buka Keamanan akun. Masukkan sandi, pindai QR dengan aplikasi authenticator, lalu masukkan enam angka terbaru. Aktivasi berlaku lima menit. Kode yang sudah dipakai harus diganti dengan kode periode berikutnya. Akun yang belum mengaktifkan fitur ini masih bisa masuk dengan sandi saja. Jaga kerahasiaan folder .data karena menyimpan kunci authenticator. Reset sandi tidak menghapus faktor kedua.
3. Di Kelola isi pilih Galeri, unggah JPG, PNG atau WebP hingga 6 MB. Gambar diperkecil dan dikodekan ulang. Isi judul yang menjelaskan foto, sumber serta izin di keterangan. Periksa draf sebelum mencentang publikasi. Buka Papan desa untuk melihatnya.
4. Warga mengajukan surat contoh. Petugas memindahkan tiket ke Diproses lalu Selesai. Admin dapat menyetujui hasil latihan satu kali. Nomor versi berubah dan persetujuan muncul di PDF. QR mencocokkan versi pada akun berwenang. Dokumen tidak memiliki tanda tangan elektronik resmi.

### PostgreSQL dan persiapan penerbitan

Secara default npm start memakai PGlite, dengan migrasi otomatis saat membuka V16. Buat cadangan dahulu untuk data lama. Pengujian PostgreSQL juga bisa dilakukan di klaster lokal terpisah yang kosong. Tetapkan PA_PG_PORT untuk port TCP lokal serta PA_PG_PASSWORD untuk pengguna postgres dan ADMIN_PASSWORD untuk inisialisasi. Server hanya menghubungi 127.0.0.1 pada mode ini. Port Supabase lokal dapat digunakan bila hak pembuatan peran dan skema tersedia. Gunakan hanya instance pengujian khusus desa. Jangan arahkan ke database toko atau tunnel. Data tidak disalin antar-mode. Cadangan dan pemeliharaan bawaan hanya untuk PGlite. Untuk kembali ke PGlite hapus PA_PG_PORT.

Jalankan npm run release untuk membuat direktori aset publik dan daftar checksum di dist. Hanya direktori publik yang boleh dilayani oleh hosting statis. Fitur akun dan tiket tetap memerlukan server terpisah. Perintah ini tidak melakukan deployment. Jangan menerbitkan folder proyek, folder data, atau ZIP sumber.

Sebelum produksi, verifikasi kontak, dokumen, titik peta, foto dan data perangkat bersama desa. Siapkan integrasi identitas, penandatangan resmi, kebijakan akses, pemulihan faktor kedua, enkripsi penyimpanan rahasia, serta pengujian beban. Antarmuka mengambil metadata entri dan semua tiket yang diizinkan. Endpoint state lama masih menyertakan foto. Uji Supabase Auth, Storage dan layanan hosting belum dilakukan. Pengujian bahasa Sunda oleh penutur lokal masih diperlukan.

Untuk mengulang uji browser setelah memasang Playwright, jalankan npm run test:ui. Uji API dengan npm test. Uji lokal tidak mengirim dokumen ke desa.

## Fitur lokal V9–V16

Buka **Ruang warga → Semua menu**. Berkas HTML mandiri berisi simulasi sementara. Gunakan server Node untuk sesi terpisah dan data persisten.

- **V9** menambah enkripsi cadangan, pemulihan sandi oleh operator dan penghapusan tiket lama. Tampilan daftar dibagi per 10 entri. API utama masih mengambil semua tiket yang boleh dibaca.
- **V10** memberi petugas laporan bulanan berdasarkan bulan masuk WIB dan status terkini. Pilih bulan dan cetak laporan atau simpan ke PDF.
- **V11** menyediakan ringkasan surat latihan. QR berisi nomor dan versi saja. Tempel hasil pindai di Cek nomor pada akun yang berhak. Pencocokan ini tidak mengesahkan isi atau tanda tangan.
- **V12** menampilkan lima titik wisata perkiraan dan daftar per dusun. Fasilitas menggunakan entri Data desa sesuai dusun. Periksa lokasi langsung sebelum mengandalkan peta.
- **V13** menampilkan persentase realisasi tiap kegiatan. Di Kelola isi, pilih Anggaran atau Pembangunan, isi pagu, realisasi, tanggal dan sumber. Petugas dapat menyiapkan draf UMKM dari tiket Usaha. Tinjau seluruh data sebelum menerbitkan.
- **V14** memeriksa perubahan setiap 15 detik selama halaman lokal aktif. Pilih pemberitahuan di Ruang warga untuk memuat ulang. Pengumuman darurat memiliki batas tanggal WIB. Kalender menggabungkan agenda tahunan dan kegiatan tambahan.
- **V15** menyediakan manifest serta cache aset publik. Buka server lokal saat tersambung dan muat ulang setelah service worker aktif. Saat offline, panduan tetap terbuka. Instalasi di Android memerlukan hosting yang didukung browser. Berkas HTML mandiri dapat dibuka langsung tanpa server.
- **V16** menambah tema gelap pada dialog, transisi dan perbaikan navigasi galeri.

### Pemeliharaan oleh operator

Hentikan server dahulu. Di Bash gunakan `read -rs PA_BACKUP_KEY` lalu `export PA_BACKUP_KEY` sebelum langkah backup. Di PowerShell 7 gunakan `$env:PA_BACKUP_KEY = Read-Host -MaskInput`. Bersihkan variabel setelah digunakan. Untuk reset sandi gunakan cara serupa dengan PA_NEW_PASSWORD, lalu jalankan `node server/maintenance.mjs reset nama_akun` setelah memeriksa identitas pemohon.

Jalankan `node server/maintenance.mjs retention 90` untuk menghitung tiket selesai atau ditolak dengan tanggapan terakhir lebih dari 90 hari lalu. Angka tersebut hanya contoh. Sesuaikan dengan kebijakan desa. Tambahkan `--hapus` hanya bila penghapusan permanen sudah disetujui. Catatan audit dan salinan cadangan tetap terpisah.

### Uji tambahan

Setelah memasang Playwright, jalankan `node tests/v16.cjs` dan `node tests/pwa.cjs`. Jalankan `python3 server/build-cache.py` dari akar proyek setelah perubahan aset dan `python3 server/preview.py` untuk membuat pratinjau di dist. Generator QR memakai qrcode-generator 1.4.4 karya Kazuhiko Arase dengan lisensi MIT.

## Uji V4 sampai V8

Buka index.html secara langsung untuk simulasi. Pilih Ruang warga → Semua menu. Buat aduan contoh, lalu pilih Ruang warga → Coba sebagai admin → Antrean layanan. Balas tiket dan kembali sebagai warga. Semua data simulasi dihapus saat halaman dimuat ulang.

Untuk data yang bertahan di komputer, gunakan Node.js 22.13 atau lebih baru dan jalankan dari folder proyek. Gunakan data fiktif saja. Perintah berikut menggunakan Bash.

```bash
npm ci
read -rs -p "Sandi admin lokal (12–128 karakter) " ADMIN_PASSWORD
export ADMIN_PASSWORD
npm start
unset ADMIN_PASSWORD
```

Di PowerShell 7, setelah npm ci gunakan perintah berikut.

```powershell
$env:ADMIN_PASSWORD = Read-Host "Sandi admin lokal" -MaskInput
npm start
Remove-Item Env:ADMIN_PASSWORD
```

Buka http://127.0.0.1:4173/ dan masuk dengan nama akun `admin`. Sandi awal hanya digunakan saat database dibuat. Setelah itu jalankan `npm start` tanpa variabel sandi. Gunakan jendela privat lain untuk membuat akun warga. Di menu Administrasi, admin dapat mengangkat atau menurunkan petugas. Sesi berlaku satu jam dan berakhir ketika server dimatikan.

- V4 menambah catatan wilayah, referensi pembangunan dan arsip pemerintahan. Data dasar halaman tetap dikelola di index.html.
- V5 menyediakan direktori usaha dengan filter dusun dan kategori, serta panduan kunjungan. Usulan usaha masuk sebagai tiket. Setelah memeriksa informasi dan izin, petugas membuat entri UMKM secara terpisah.
- V6 menyediakan akun, pengelolaan isi, draf, publikasi lokal, dan riwayat. Galeri menerima unggahan atau tautan foto. Untuk menghapus terbitan, simpan sebagai draf terlebih dahulu.
- V7 menyediakan tiket surat, aduan, informasi dan usaha. Pemohon dapat menambahkan keterangan saat petugas meminta perbaikan. Gunakan Muat ulang untuk melihat balasan terbaru.
- V8 menambah pembatasan akses, pengujian, cadangan, dan sitemap. Uji server dengan `npm test`. Untuk uji tampilan ikuti petunjuk Playwright di bawah dan jalankan `npm run test:ui`.

## Pencadangan lokal

Hentikan server dengan Ctrl+C. Cadangan V16 dienkripsi. Tetapkan PA_BACKUP_KEY minimal 16 karakter untuk simpan dan pemulihan. Simpan kunci terpisah. Cadangan V8 memakai format lama, gunakan aplikasi V8 untuk memulihkannya. Simpan secara privat dan pulihkan hanya dari cadangan tepercaya.

```bash
npm run backup -- save desa.backup
npm run backup -- restore desa.backup
PA_FOLDER=restored npm start
```

Pemulihan memerlukan folder tujuan baru di .data/restored dan tidak menimpa .data/local. Di PowerShell tetapkan `$env:PA_FOLDER = "restored"` sebelum npm start. Tanpa pengaturan tersebut server membuka data awal. Setelah penghentian paksa, pastikan proses server sudah berhenti sebelum menghapus folder lock kosong dalam direktori database aktif.

## Batas penggunaan

PostgreSQL berjalan melalui PGlite. Identitas transaksi ditetapkan oleh server lokal. Migrasi SQL mengandalkan peran server tepercaya. Jangan menghubungkan peran aplikasi langsung ke klien atau menjalankan migrasi ini di proyek toko. Supabase Auth, penyimpanan berkas, pengiriman ke kantor desa dan penerbitan online belum diaktifkan. Sebelum peluncuran, verifikasi data resmi, tetapkan pengelola dan kebijakan privasi, serta uji ulang autentikasi dan izin di lingkungan tujuan terpisah.

## Perubahan sampai V3

- **V1.1** memperbaiki riwayat navigasi, pengembalian fokus, menu kecil, dan area sentuh pada tautan direktori.
- **V1.2** menambahkan saran pencarian dan istilah sehari-hari. Ketik “jadwal posyandu Pendeuy” untuk menyiapkan pertanyaan sesuai dusun. Hasil pencarian mengarah ke informasi atau kontak yang relevan, termasuk ketika jadwal belum diumumkan.
- **V2** memperbarui beranda, menandai bagian aktif, menampilkan posisi kartu, dan menambahkan grafik lahan yang dapat dipilih.
- **V3** menambahkan gerak mengikuti guliran, transisi menu, animasi statistik, dan pembesaran foto. Pengaturan “Kurangi gerakan” pada perangkat mematikan efek gerak tambahan.

## Menjalankan situs

Buka `index.html` di peramban. Untuk menguji penyalinan tautan gunakan server lokal di atas. Jangan bagikan direktori proyek lewat server berkas karena folder database bersifat privat. Tautan lokal tidak bisa dipakai penerima di perangkat lain. Tombol salin tautan disembunyikan jika halaman dibuka sebagai berkas lokal.

Halaman memakai HTML, CSS, dan JavaScript biasa. Versi statis hanya menampilkan panduan. Database hanya tersedia saat server Node dijalankan. Alur GitHub Pages yang sudah ada menerbitkan perubahan di `main` ke https://booiyk.github.io/desa-padaasih/. Periksa pratinjau sebelum menggabungkan perubahan. Jika alamat berubah, sesuaikan URL absolut di `index.html` dan elemen `base` di `404.html`.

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
