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
      "Admin Console dipakai untuk mengelola organisasi, orang-orangnya, dan aplikasi yang masuk lewat Monexa. Menunya berbeda untuk admin organisasi dan admin platform.",
    topics: [
      {
        title: "Dua jenis admin",
        points: [
          "Admin organisasi mengelola organisasinya sendiri lewat menu Anggota, Tampilan, dan Aktivitas, sesuai izinnya. Nama organisasi selalu tertulis di judul halaman.",
          "Admin platform mengelola semua organisasi lewat menu Organisasi, Semua akun, Aplikasi, dan Aktivitas. Buka satu organisasi untuk mengatur anggotanya; tidak perlu berpindah organisasi.",
          'Membuka halaman tanpa izin menampilkan "Akses dibatasi". Tekan Kembali, atau minta akses ke admin.',
          "Jika akun belum punya akses ke menu apa pun, hubungi admin organisasi Anda.",
        ],
      },
      {
        title: "Masuk dan keluar",
        steps: [
          "Buka Admin Console. Anda diarahkan ke halaman login Monexa (atau form Masuk berisi Username dan Password).",
          "Setelah masuk, Anda langsung dibawa ke menu pertama Anda.",
          "Untuk keluar, pilih Keluar di menu akun pada sidebar, lalu tekan Logout di halaman konfirmasi.",
        ],
        note: 'Jika muncul "Sesi Anda telah berakhir", tekan Masuk kembali. Draft form yang belum dikirim ikut dihapus saat logout.',
      },
      {
        title: "Berpindah organisasi",
        description:
          "Untuk admin organisasi yang tergabung di lebih dari satu organisasi. Organisasi yang sedang dibuka tampil di bawah logo pada sidebar.",
        steps: [
          "Klik nama organisasi di sidebar.",
          "Pilih organisasi tujuan (yang sedang dibuka bertanda centang).",
          "Halaman dimuat ulang dan menu menyesuaikan hak akses Anda di organisasi tersebut.",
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
    id: "organisasi",
    title: "Organisasi",
    icon: Building2,
    href: "/orgs",
    access: "Khusus admin platform",
    intro:
      "Daftar semua organisasi. Halaman tiap organisasi berisi anggota, aplikasi, dan tampilannya.",
    topics: [
      {
        title: "Menyiapkan organisasi baru",
        steps: [
          "Tekan Tambah organisasi dan isi Nama. Kode organisasi terisi otomatis dan bisa diubah. Tekan Lanjut.",
          'Nyalakan aplikasi yang dipakai. Nyalakan "Klien boleh mengelola anggotanya sendiri" jika organisasi itu akan punya admin sendiri.',
          "Tambahkan orang pertama beserta aksesnya, lalu salin password sementara yang tampil.",
        ],
        note: 'Setiap langkah boleh dilewati. Halaman organisasi menampilkan "Penyiapan belum selesai" selama aplikasi atau anggotanya belum ada.',
      },
      {
        title: "Mengatur satu organisasi",
        description: "Tekan Lihat detail untuk membuka halaman organisasi. Isinya empat tab:",
        points: [
          "Anggota: siapa saja yang tergabung dan apa aksesnya.",
          "Aplikasi: nyalakan atau matikan aplikasi untuk organisasi ini. Saat dimatikan, semua anggotanya langsung keluar dari aplikasi itu.",
          "Tampilan: logo dan warna organisasi, termasuk di halaman login.",
          "Info: Nama, Kode organisasi, dan status aktif.",
        ],
        note: "Kode organisasi hanya huruf kecil, angka, dan tanda hubung (-), maksimal 63 karakter, dan harus unik. Jika diubah, aplikasi yang memakai kode lama perlu diperbarui.",
      },
      {
        title: "Menonaktifkan organisasi",
        description:
          "Pilih Nonaktifkan dari menu di baris organisasi atau dari tab Info. Anggotanya tidak bisa masuk sampai organisasi diaktifkan lagi.",
      },
    ],
  },
  {
    id: "anggota",
    title: "Anggota",
    icon: Users,
    href: "/members",
    platformHref: "/orgs",
    access: "Butuh izin kelola anggota",
    intro:
      "Siapa saja yang tergabung di satu organisasi, apa aksesnya di tiap aplikasi, dan statusnya. Admin platform membukanya dari halaman organisasi.",
    topics: [
      {
        title: "Menambah orang",
        description: "Satu form untuk orang yang sudah maupun belum punya akun Monexa.",
        steps: [
          "Tekan Tambah orang, isi Email, lalu tekan Lanjut.",
          "Jika belum punya akun, isi Nama (dan Username bila perlu). Jika sudah punya, password-nya tidak berubah.",
          "Pilih Akses di tiap aplikasi.",
          "Tekan Tambahkan. Untuk akun baru, salin password sementara yang muncul dan berikan ke orangnya.",
        ],
      },
      {
        title: "Mengatur akses",
        description:
          "Akses adalah peran yang dipegang seseorang di tiap aplikasi. Satu orang boleh memegang beberapa peran.",
        steps: [
          "Tekan Lihat detail, atau Atur akses pada orang yang belum punya akses.",
          "Centang peran yang sesuai di tiap aplikasi.",
          "Tekan Simpan akses.",
        ],
        note: '"Belum punya akses" berarti orang itu bisa masuk, tetapi belum bisa melakukan apa pun. Mengubah akses butuh izin menetapkan peran.',
      },
      {
        title: "Reset password, nonaktifkan, atau keluarkan",
        points: [
          "Reset password: password lama langsung tidak berlaku, password baru tampil sekali.",
          "Nonaktifkan: orang itu tidak bisa masuk ke organisasi ini sampai Anda memilih Aktifkan.",
          "Keluarkan dari organisasi: orang itu dilepas dari organisasi ini, akunnya tetap ada.",
          '"Akun nonaktif" berarti akunnya dimatikan untuk semua organisasi. Hanya admin platform yang bisa mengaktifkannya, dari Semua akun.',
          'Baris milik Anda sendiri (berlabel "Anda") tidak punya aksi.',
        ],
      },
    ],
  },
  {
    id: "tampilan",
    title: "Tampilan",
    icon: Image,
    href: "/branding",
    platformHref: "/orgs",
    access: "Butuh izin kelola tampilan",
    intro:
      "Logo dan tema organisasi, di aplikasi dan di halaman login. Admin platform membukanya dari tab Tampilan di halaman organisasi.",
    topics: [
      {
        title: "Mengatur logo",
        steps: [
          "Pada kartu Logo, seret file ke kotak unggah atau tekan Pilih logo.",
          "Periksa hasilnya, lalu tekan Simpan.",
        ],
        points: [
          "Logo (latar terang): logo berwarna untuk latar putih.",
          "Logo versi putih (latar gelap): opsional, PNG atau WebP transparan untuk mode gelap.",
          "Format PNG, JPG, atau WebP, maksimal 512 KB.",
        ],
        note: "Perubahan logo bisa butuh hingga 5 menit untuk tampil di semua aplikasi.",
      },
      {
        title: "Mengatur tema",
        points: [
          "Mode: terang atau gelap.",
          "Warna utama: dipakai untuk tombol, link, dan menu aktif. Kosongkan untuk warna bawaan aplikasi.",
          "Pratinjau aplikasi dan halaman login berubah selagi Anda mengedit; tekan Simpan untuk menerapkannya.",
        ],
      },
      {
        title: "Kapan halaman login memakai tampilan organisasi",
        description:
          "Logo dan warna organisasi tampil untuk orang yang pernah masuk ke organisasi itu di browser yang sama. Login pertama memakai tampilan Monexa, kecuali aplikasinya dipasangi kode organisasi.",
        note: "Di komputer bersama, orang berikutnya melihat tampilan organisasi yang terakhir masuk sampai ia masuk sendiri.",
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
      "Riwayat tindakan admin, mis. anggota ditambahkan atau akses diubah. Halaman ini hanya untuk dibaca.",
    topics: [
      {
        title: "Mencari aktivitas",
        points: [
          "Aksi: ketik nama aksi untuk menyaring.",
          "Rentang tanggal: batasi ke periode tertentu.",
          "Organisasi: hanya untuk admin platform; admin organisasi selalu melihat organisasinya sendiri.",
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
    id: "semua-akun",
    title: "Semua akun",
    icon: UserCog,
    href: "/users",
    access: "Khusus admin platform",
    intro: "Semua akun di Monexa, lintas organisasi. Untuk memberi akses, buka organisasinya.",
    topics: [
      {
        title: "Melihat satu akun",
        description:
          "Tekan Lihat detail untuk melihat semua organisasi orang itu. Klik nama organisasi untuk membuka anggotanya.",
      },
      {
        title: "Menambah akun tanpa organisasi",
        steps: [
          "Tekan Tambah akun.",
          "Isi Email dan Nama, serta Username bila perlu.",
          "Tekan Simpan, lalu salin password sementara yang tampil sekali.",
        ],
        note: "Biasanya lebih mudah memakai Tambah orang di halaman organisasi: akun, keanggotaan, dan aksesnya dibuat sekaligus.",
      },
      {
        title: "Admin platform",
        points: [
          "Jadikan admin platform memberi akses penuh ke seluruh platform, termasuk semua organisasi.",
          "Cabut admin platform menghapus akses tersebut.",
          "Anda tidak bisa mengubah akun Anda sendiri.",
        ],
      },
      {
        title: "Reset password dan status akun",
        points: [
          "Reset password menampilkan password baru sekali.",
          "Nonaktifkan membuat akun tidak bisa masuk ke organisasi mana pun sampai diaktifkan lagi.",
        ],
      },
    ],
  },
  {
    id: "aplikasi",
    title: "Aplikasi",
    icon: AppWindow,
    href: "/apps",
    access: "Khusus admin platform",
    intro:
      "Daftarkan aplikasi yang memakai login Monexa, lalu atur permission, peran, dan tampilan halaman loginnya.",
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
        note: "Aplikasi baru belum dipakai siapa pun. Nyalakan untuk organisasi dari tab Aplikasi di halaman organisasinya.",
      },
      {
        title: "Permission dan peran",
        steps: [
          "Buka aplikasi dari daftar, lalu tab Permission. Tambahkan permission dengan format group:action, mis. org.member:manage.",
          "Di tab Peran, tekan Tambah peran dan isi Nama serta Deskripsi. Deskripsi tampil saat admin memilih akses, jadi tulis apa yang bisa dilakukan.",
          "Pada kartu peran, pilih permission-nya lalu tekan Simpan permission.",
          "Berikan peran itu ke orang lewat akses di tab Anggota organisasinya.",
        ],
        note: "Menghapus permission juga menghapusnya dari semua peran. Menghapus peran mencabutnya dari semua orang yang memegangnya.",
      },
      {
        title: "Tampilan login",
        points: [
          "Judul dan Deskripsi tampil di panel kiri halaman login.",
          "Warna awal dan Warna akhir membentuk gradien (#rrggbb). Perhatikan label Kontras cukup. Warna utama organisasi menggantikannya bila organisasinya dikenali.",
          "Logo aplikasi (maks. 512 KB) dan Gambar pratinjau (maks. 1,5 MB, disarankan 16:10).",
          "Kembalikan ke default menghapus semua isian teks dan warna.",
        ],
      },
      {
        title: "Rotasi secret dan menonaktifkan",
        points: [
          "Rotasi secret: secret lama langsung tidak berlaku. Perbarui konfigurasi aplikasi dengan secret baru.",
          "Nonaktifkan: tidak ada yang bisa masuk lewat aplikasi ini sampai diaktifkan lagi.",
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
        title: "Seseorang tidak bisa masuk",
        points: [
          'Pastikan statusnya Aktif di daftar anggota, bukan Nonaktif atau "Akun nonaktif".',
          "Pastikan organisasinya aktif dan aplikasi yang dipakai dinyalakan untuk organisasi itu.",
          "Jika lupa password, lakukan Reset password.",
        ],
      },
      {
        title: "Bisa masuk, tetapi tidak bisa melakukan apa pun",
        description:
          'Orang itu belum punya akses di aplikasi tersebut. Cari label "Belum punya akses" di daftar anggota, lalu tekan Atur akses.',
      },
      {
        title: "Menu yang dicari tidak muncul",
        description:
          "Menu mengikuti hak akses Anda. Jika Anda tergabung di beberapa organisasi, coba pindah organisasi; jika tidak, minta admin menambahkan izinnya.",
      },
      {
        title: "Password sementara terlewat disalin",
        description:
          "Nilainya tidak bisa ditampilkan ulang. Lakukan Reset password untuk membuat password baru.",
      },
    ],
  },
];
