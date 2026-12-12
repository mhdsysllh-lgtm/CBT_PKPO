# CBT PKPO

35 soal, 45 menit, 100 poin. Next.js + Supabase, deploy ke Vercel.

## Setup
1. Buat proyek Supabase, jalankan `schema.sql` di SQL Editor.
2. Isi variabel lingkungan pada Vercel dari `.env.example`.
3. Buat peserta/kode melalui SQL Editor (contoh di bawah).
4. Deploy repository ke Vercel. Pastikan `SUPABASE_SERVICE_ROLE_KEY` hanya di server.

```sql
insert into participants(code) values ('PKPO-001'),('PKPO-002');
```

Akses peserta: `/`; admin: `/admin` dengan `ADMIN_PASSWORD`. Untuk penggunaan produksi, tambahkan rate limiting, CAPTCHA pada login kode, autentikasi admin yang lebih kuat, backup database, serta uji beban. Jangan gunakan data pasien asli.

Catatan: peserta tanpa email menggunakan kode unik, bukan verifikasi identitas yang kuat. Timer ditegakkan server berdasarkan waktu mulai. Saat waktu habis, peserta harus mengirim; server juga akan menolak perubahan setelah waktu habis dan menilai jawaban yang sudah tersimpan. Setiap jawaban disimpan otomatis melalui API.
