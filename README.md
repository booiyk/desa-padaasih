# Desa Padaasih

Konsep halaman depan Desa Padaasih, Conggeang, Sumedang. **Belum situs resmi desa.**

Situs: https://booiyk.github.io/desa-padaasih/

HTML, CSS, dan JavaScript tanpa pustaka. Untuk melihatnya di komputer, buka `index.html`. Setiap perubahan di `main` terbit sendiri dalam satu sampai dua menit.

## Mengisi data desa

Semuanya di `index.html`, cari tulisan berikut:

| Yang diisi | Cari | Hasilnya |
| --- | --- | --- |
| Nomor WhatsApp | `id="nomor"` | Semua tombol "Salin pesan" menjadi "Kirim lewat WhatsApp" |
| Jam layanan | `<dt>Jam layanan</dt>` | Tampil di kaki halaman |
| Tautan APBDes | `<dt>APBDes</dt>` | Barisnya tampil setelah terisi |
| Agenda | `class="acara"` | Salin satu baris, ganti tanggal dan judulnya. Kalender digambar otomatis, dan agenda yang sudah lewat hilang sendiri. Beri `data-tiap-tahun` kalau berulang setiap tahun |
| Kabar | `class="kabar"` | Salin satu baris, ganti tautan, tanggal, judul, dan fotonya |

## Berkas

- `index.html`, `css/gaya.css`, `js/situs.js`: halaman, tampilan, dan perilakunya
- `404.html`: halaman untuk alamat yang salah
- `foto/`: foto sementara dan peta. Kredit foto ada di bagian bawah halaman, `bagikan.jpg` tampil saat tautan dibagikan
- `font/`: font, beserta lisensi font dan ikon
- `DESAIN.md`: catatan desain dan daftar yang masih perlu diisi

Kalau situs pindah ke alamat lain, ganti `https://booiyk.github.io/desa-padaasih/` di `index.html` dan `<base>` di `404.html`.

Data peta © kontributor OpenStreetMap dan Overture Maps Foundation, ketinggian dari Terrain Tiles.
