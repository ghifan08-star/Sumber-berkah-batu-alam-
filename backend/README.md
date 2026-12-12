# Backend admin dan kasir

Backend ini untuk **Hostinger PHP + MySQL**. GitHub Pages hanya menampilkan website pelanggan dan halaman login admin; GitHub Pages tidak menjalankan PHP atau menyimpan transaksi.

## Data penjualan

- Kasir membuat transaksi **setelah pembayaran diterima**. Metode: tunai, transfer, atau QRIS.
- Chat WhatsApp tidak otomatis menjadi pemasukan.
- Transaksi salah dapat dibatalkan dengan alasan. Catatannya tetap ada; analitik mengecualikan status `void`.
- Harga dan nama item disimpan sebagai snapshot pada saat transaksi agar laporan lama tidak berubah jika katalog diperbarui.

## Penyiapan di Hostinger saat disetujui

Jalankan `bash scripts/package-hostinger.sh` dari repo. Arsip `/tmp/sbba-hostinger-release.zip` berisi build untuk akar domain (`/`), API PHP, katalog kasir, skema database, dan template konfigurasi. Folder `review/` yang berisi screenshot data uji tidak dimasukkan. Arsip **tidak** memuat kredensial atau akun admin.

1. Buat database MySQL khusus, jalankan `schema.sql` melalui phpMyAdmin.
2. Letakkan folder `sbba-private` **satu tingkat di atas document root subdomain**. Pada sebagian akun subdomain document root berada di dalam `public_html`; karena itu paket menyertakan `.htaccess` yang menolak akses web ke folder privat. Salin `config.example.php` sebagai `sbba-private/config.php`, isi kredensial database dan `app_key` acak minimal 64 karakter (misalnya keluaran `openssl rand -hex 32`). `catalog_file` menunjuk ke `catalog.json` di folder yang sama. Pastikan folder privat tidak dapat diakses melalui web.
3. Salin `api/index.php` ke `public_html/api/index.php`. API akan mencari `sbba-private/config.php` di direktori induk `public_html`. Aktifkan HTTPS.
4. Jika hanya ada File Manager, buka `https://DOMAIN/api/setup-admin.php` setelah HTTPS aktif. Masukkan `app_key` yang hanya ada di `sbba-private/config.php`, email admin, dan kata sandi minimal 12 karakter. Setelah akun dibuat, **hapus** `public_html/api/setup-admin.php` melalui File Manager. Halaman ini hanya menerima akun pertama dan terkunci setelah akun ada. Jangan kirim kunci atau kata sandi di chat. Jika ada SSH/CLI PHP, alternatifnya gunakan `bin/create-admin.php` dengan variabel `SBBA_CONFIG_FILE` dan `SBBA_ADMIN_PASSWORD`.
5. Unggah **isi** folder `public_html/` dari arsip ke document root domain. Pastikan `sbba-private/` berada di luar document root. Jangan unggah seluruh arsip ke `public_html`.
6. Uji `https://DOMAIN/`, `https://DOMAIN/admin/`, artikel, gambar produk, dan `https://DOMAIN/api/index.php?action=me` (sebelum login harus merespons JSON `401`). Masuk dengan akun admin lalu uji transaksi yang dibayar dan pembatalannya pada database staging sebelum memakai database produksi.

Sebelum deployment, uji pada staging dengan salinan database kosong. Jangan menaruh `config.php`, file SQL, atau kredensial di `public_html` atau GitHub Pages.
