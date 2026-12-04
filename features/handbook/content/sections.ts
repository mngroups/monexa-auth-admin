import {
  AppWindow,
  BookOpen,
  Building2,
  History,
  Image,
  LogIn,
  UserCog,
  Users,
} from "lucide-react";

import type { HandbookSection } from "../schema";

/** The Admin Console handbook, one section per menu. Copy follows the UI labels. */
export const HANDBOOK_SECTIONS: HandbookSection[] = [
  {
    id: "mulai",
    title: "Mulai di sini",
    icon: BookOpen,
    intro:
      "Admin Console dipakai untuk mengelola akun, organisasi, dan aplikasi yang masuk lewat Monexa. Menu yang Anda lihat mengikuti hak akses Anda di organisasi yang sedang aktif.",
    topics: [
      {
        title: "Masuk dan keluar",
        steps: [
          "Buka Admin Console. Anda diarahkan ke halaman login Monexa (atau form Masuk berisi Username dan Password).",
          "Setelah masuk, Anda langsung dibawa ke menu pertama yang boleh Anda buka.",
          "Untuk keluar, pilih Keluar di menu akun pada sidebar, lalu tekan Logout di halaman konfirmasi.",
        ],
        note: 'Jika muncul "Sesi Anda telah berakhir", tekan Masuk kembali. Draft form yang belum dikirim ikut dihapus saat logout.',
      },
      {
        title: "Berpindah organisasi",
        description:
          "Organisasi aktif tampil sebagai chip di bawah logo pada sidebar. Pilihan pindah hanya muncul jika Anda tergabung di lebih dari satu organisasi.",
        steps: [
          "Klik chip organisasi di sidebar.",
          "Pilih organisasi tujuan (yang aktif bertanda centang).",
          "Halaman dimuat ulang dan menu menyesuaikan hak akses Anda di organisasi tersebut.",
        ],
      },
      {
        title: "Hak akses dan menu",
        points: [
          "Anggota, Branding, dan Aktivitas tersedia untuk admin organisasi sesuai izin masing-masing.",
          "Organisasi, Aplikasi, dan Pengguna hanya untuk platform admin.",
          'Membuka halaman tanpa izin menampilkan "Akses dibatasi". Tekan Kembali, atau minta akses ke admin.',
          "Jika akun belum punya akses ke menu apa pun, hubungi admin organisasi Anda.",
        ],
      },
      {
        title: "Password dan secret sekali tampil",
        description:
          "Password sementara, password hasil reset, dan client secret hanya ditampilkan satu kali.",
        steps: [
          "Tekan Salin pada jendela yang muncul (atau salin manual dari kolomnya).",
          "Kirimkan ke pemiliknya lewat saluran yang aman.",
          "Tekan Selesai. Setelah ditutup, nilainya tidak bisa dilihat lagi; lakukan reset atau rotasi jika hilang.",
        ],
      },
    ],
  },
  {
    id: "anggota",
    title: "Anggota",
    icon: Users,
    href: "/members",
    access: "Butuh izin kelola anggota",
    intro:
      "Kelola siapa saja yang tergabung di organisasi Anda, role mereka di tiap aplikasi, dan status akunnya.",
    topics: [
      {
        title: "Menambah anggota baru",
        steps: [
          "Tekan Tambah anggota.",
          "Isi Email dan Nama (wajib), serta Username bila perlu.",
          "Tekan Simpan, lalu salin password sementara yang muncul dan berikan ke anggota tersebut.",
        ],
      },
      {
        title: "Menambahkan pengguna yang sudah punya akun",
        steps: [
          "Tekan Tambah anggota lama.",
          "Masukkan email akun yang sudah terdaftar di Monexa.",
          "Tekan Tambah.",
        ],
      },
      {
        title: "Mengatur role",
        description: "Role menentukan apa yang bisa dilakukan anggota di setiap aplikasi.",
        steps: [
          "Buka menu Aksi pada baris anggota, pilih Atur role.",
          'Pilih satu atau beberapa role. Setiap pilihan tertulis "Aplikasi · Role".',
          "Tekan Simpan.",
        ],
        note: "Atur role hanya muncul jika Anda punya izin menetapkan role.",
      },
      {
        title: "Reset password, nonaktifkan, atau keluarkan",
        points: [
          "Reset password: password lama langsung tidak berlaku, password baru tampil sekali.",
          "Nonaktifkan: anggota tidak bisa masuk sampai Anda memilih Aktifkan.",
          "Keluarkan dari org: anggota dilepas dari organisasi ini, akunnya tetap ada.",
          'Baris milik Anda sendiri (berlabel "Anda") tidak punya menu aksi.',
        ],
      },
    ],
  },
  {
    id: "branding",
    title: "Branding",
    icon: Image,
    href: "/branding",
    access: "Butuh izin kelola branding",
    intro: "Atur logo organisasi yang tampil di halaman login.",
    topics: [
      {
        title: "Mengunggah logo",
        steps: [
          "Pada kartu Logo login, seret file ke kotak unggah atau tekan Pilih logo.",
          "Periksa hasilnya di Pratinjau halaman login, termasuk Mode gelap.",
          "Tekan Simpan.",
        ],
        points: [
          "Logo (latar terang): logo berwarna untuk latar putih.",
          "Logo versi putih (latar gelap): opsional, PNG atau WebP transparan untuk mode gelap.",
          "Format PNG, JPG, atau WebP, maksimal 512 KB.",
        ],
        note: "Perubahan logo bisa butuh hingga 5 menit untuk tampil di semua aplikasi.",
      },
      {
        title: "Mengganti atau menghapus logo",
        points: [
          "Ganti: pilih file baru lalu Simpan.",
          "Hapus logo: halaman login kembali ke tampilan bawaan tanpa logo organisasi.",
          "Hapus logo versi putih: mode gelap kembali memakai logo biasa.",
        ],
      },
    ],
  },
  {
    id: "aktivitas",
    title: "Aktivitas",
    icon: History,
    href: "/activity",
    access: "Butuh izin lihat aktivitas",
    intro:
      "Riwayat tindakan admin, mis. anggota ditambahkan atau role diubah. Halaman ini hanya untuk dibaca.",
    topics: [
      {
        title: "Mencari aktivitas",
        points: [
          "Aksi: ketik nama aksi untuk menyaring.",
          "Rentang tanggal: batasi ke periode tertentu.",
          "Organisasi: hanya untuk platform admin; admin organisasi selalu melihat organisasinya sendiri.",
          "Reset filter mengembalikan semua filter.",
        ],
      },
      {
        title: "Membaca tabel",
        points: [
          "Waktu: kapan tindakan terjadi.",
          "Aksi dan Target: apa yang dilakukan dan pada objek apa.",
          "Pelaku dan IP: siapa yang melakukan dan dari mana.",
        ],
      },
    ],
  },
  {
    id: "organisasi",
    title: "Organisasi",
    icon: Building2,
    href: "/orgs",
    access: "Khusus platform admin",
    intro: "Kelola organisasi, aplikasi yang boleh dipakai tiap organisasi, dan logonya.",
    topics: [
      {
        title: "Membuat organisasi",
        steps: [
          "Tekan Tambah organisasi.",
          "Isi Nama dan Slug. Slug dipakai di URL login organisasi.",
          "Tekan Simpan.",
        ],
        note: "Slug hanya huruf kecil, angka, dan tanda hubung (-), maksimal 63 karakter, dan harus unik.",
      },
      {
        title: "Mengatur detail organisasi",
        description: "Pilih Detail pada menu Aksi untuk membuka tiga tab:",
        points: [
          "Info: ubah Nama dan Slug.",
          "Aplikasi: nyalakan atau matikan aplikasi untuk organisasi ini. Mematikan aplikasi mencabut akses anggota ke aplikasi itu.",
          "Logo: sama seperti menu Branding.",
        ],
      },
      {
        title: "Menonaktifkan organisasi",
        description:
          "Nonaktifkan dari menu Aksi. Anggotanya tidak bisa masuk sampai organisasi diaktifkan lagi.",
      },
    ],
  },
  {
    id: "aplikasi",
    title: "Aplikasi",
    icon: AppWindow,
    href: "/apps",
    access: "Khusus platform admin",
    intro:
      "Daftarkan aplikasi yang memakai login Monexa, lalu atur permission, role, dan tampilan halaman loginnya.",
    topics: [
      {
        title: "Mendaftarkan aplikasi",
        steps: [
          "Tekan Tambah aplikasi.",
          "Isi Client ID (tidak bisa diubah setelah dibuat) dan Nama.",
          "Isi Redirect URI dan Post-logout redirect URI, satu URL lengkap per baris.",
          "Pilih Grant yang diizinkan, minimal satu. Masa berlaku token boleh dikosongkan.",
          "Tekan Simpan, lalu simpan Client secret yang tampil sekali.",
        ],
      },
      {
        title: "Permission dan role",
        steps: [
          "Buka aplikasi dari daftar, lalu tab Permission. Tambahkan permission dengan format group:action, mis. org.member:manage.",
          "Di tab Role, tekan Tambah role dan isi Nama serta Deskripsi.",
          "Pada kartu role, pilih permission-nya lalu tekan Simpan permission.",
          "Tetapkan role ke anggota lewat menu Anggota → Atur role.",
        ],
        note: "Menghapus permission juga menghapusnya dari semua role. Menghapus role mencabutnya dari semua pengguna.",
      },
      {
        title: "Tampilan login",
        points: [
          "Judul dan Deskripsi tampil di panel kiri halaman login.",
          "Warna awal dan Warna akhir membentuk gradien (#rrggbb). Perhatikan label Kontras cukup.",
          "Logo aplikasi (maks. 512 KB) dan Gambar pratinjau (maks. 1,5 MB, disarankan 16:10).",
          "Kembalikan ke default menghapus semua isian teks dan warna.",
        ],
      },
      {
        title: "Rotasi secret dan menonaktifkan",
        points: [
          "Rotasi secret: secret lama langsung tidak berlaku. Perbarui konfigurasi aplikasi dengan secret baru.",
          "Nonaktifkan: pengguna tidak bisa masuk lewat aplikasi ini sampai diaktifkan lagi.",
        ],
      },
    ],
  },
  {
    id: "pengguna",
    title: "Pengguna",
    icon: UserCog,
    href: "/users",
    access: "Khusus platform admin",
    intro: "Kelola semua akun di platform, lintas organisasi, termasuk platform admin.",
    topics: [
      {
        title: "Menambah pengguna",
        steps: [
          "Tekan Tambah pengguna.",
          "Isi Email dan Nama, serta Username bila perlu.",
          "Tekan Simpan, lalu salin password sementara yang tampil sekali.",
        ],
        note: "Menambah pengguna tidak otomatis memasukkannya ke organisasi. Tambahkan lewat menu Anggota.",
      },
      {
        title: "Platform admin",
        points: [
          "Jadikan platform admin memberi akses penuh ke seluruh platform, termasuk semua organisasi.",
          "Cabut platform admin menghapus akses tersebut.",
          "Anda tidak bisa mengubah akun Anda sendiri.",
        ],
      },
      {
        title: "Reset password dan status akun",
        points: [
          "Reset password menampilkan password baru sekali.",
          "Nonaktifkan membuat pengguna tidak bisa masuk sampai diaktifkan lagi.",
        ],
      },
    ],
  },
  {
    id: "masalah-umum",
    title: "Masalah umum",
    icon: LogIn,
    intro: "Hal yang sering ditanyakan beserta penyelesaiannya.",
    topics: [
      {
        title: "Anggota tidak bisa masuk",
        points: [
          "Pastikan status anggota Aktif di menu Anggota.",
          "Pastikan organisasinya aktif dan aplikasi yang dipakai dinyalakan untuk organisasi itu.",
          "Pastikan anggota punya role di aplikasi tersebut.",
          "Jika lupa password, lakukan Reset password.",
        ],
      },
      {
        title: "Menu yang dicari tidak muncul",
        description:
          "Menu mengikuti hak akses di organisasi aktif. Coba pindah organisasi, atau minta admin menambahkan izin yang diperlukan.",
      },
      {
        title: "Password sementara terlewat disalin",
        description:
          "Nilainya tidak bisa ditampilkan ulang. Lakukan Reset password untuk membuat password baru.",
      },
    ],
  },
];
