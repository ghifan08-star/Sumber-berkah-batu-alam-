# Backend admin dan kasir

Backend ini untuk **Hostinger PHP + MySQL**. GitHub Pages hanya menampilkan website pelanggan dan halaman login admin; GitHub Pages tidak menjalankan PHP atau menyimpan transaksi.

## Data penjualan

- Kasir membuat transaksi **setelah pembayaran diterima**. Metode: tunai, transfer, atau QRIS.
- Chat WhatsApp tidak otomatis menjadi pemasukan.
- Transaksi salah dapat dibatalkan dengan alasan. Catatannya tetap ada; analitik mengecualikan status `void`.
- Harga dan nama item disimpan sebagai snapshot pada saat transaksi agar laporan lama tidak berubah jika katalog diperbarui.

## Penyiapan di Hostinger saat disetujui

1. Buat database MySQL khusus, jalankan `schema.sql` melalui phpMyAdmin.
2. Di luar `public_html`, buat folder `sbba-private`. Salin `config.example.php` sebagai `sbba-private/config.php`, isi kredensial database dan `app_key` acak minimal 64 karakter (misalnya keluaran `openssl rand -hex 32`). Salin `catalog.json` ke folder yang sama, lalu arahkan `catalog_file` ke berkas itu. Folder privat tidak boleh dapat diakses melalui web.
3. Salin `api/index.php` ke `public_html/api/index.php`. API akan mencari `sbba-private/config.php` di direktori induk `public_html`. Aktifkan HTTPS.
4. Dengan SSH/CLI PHP, buat akun admin memakai `bin/create-admin.php` dan variabel `SBBA_CONFIG_FILE` serta `SBBA_ADMIN_PASSWORD`. Masukkan kata sandi di terminal Hostinger, **jangan di chat atau Git**. Hapus variabel sementara setelah selesai.
5. Unggah build Vite ke `public_html` setelah review desain disetujui. Pastikan `/admin/` dan `/api/index.php?action=me` dapat diakses.

Sebelum deployment, uji pada staging dengan salinan database kosong. Jangan menaruh `config.php`, file SQL, atau kredensial di `public_html` atau GitHub Pages.
