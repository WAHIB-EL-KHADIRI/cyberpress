use serde::{Deserialize, Serialize};

/// A single quiz question with automatic explanation feedback.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuizQuestion {
    pub id: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub correct_index: usize,
    pub explanation: String,
}

/// Interactive learning module following the 4-step pattern:
/// (1) Analogy -> (2) Live Experiment -> (3) Quiz -> (4) Flag Mission.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LearningModule {
    pub id: String,
    pub number: u8,
    pub tier: String,
    pub title: String,
    pub subtitle: String,
    pub mode_tags: Vec<String>,
    pub analogy_md: String,
    pub experiments: Vec<String>,
    pub hints: Vec<String>,
    pub quizzes: Vec<QuizQuestion>,
    pub flags: Vec<FlagMission>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FlagMission {
    pub id: String,
    pub title: String,
    pub team: String,
    pub xp: u32,
    pub description: String,
    #[serde(skip_serializing)]
    pub expected_flag: String,
}

/// Build the initial MVP v0.1 curriculum (Modul 0, Modul 1 Review, Modul 2 Red+Blue Team).
pub fn default_modules() -> Vec<LearningModule> {
    vec![
        LearningModule {
            id: "modul-0".into(),
            number: 0,
            tier: "TINGKAT 1 · FONDASI".into(),
            title: "Cara Kerja Komputer & Memori".into(),
            subtitle: "CPU, RAM, Storage, Stack vs Heap — jembatan menuju Rust Ownership.".into(),
            mode_tags: vec!["FONDASI".into(), "LAB HARDWARE".into()],
            analogy_md: "Bayangkan komputer seperti **dapur restoran**:\n\
- **CPU** adalah **koki** yang memotong, memasak, dan mengeksekusi instruksi resep secepat kilat.\n\
- **RAM** adalah **meja dapur** tempat bahan siap olah ditaruh — super cepat dijangkau koki, tapi langsung bersih saat dapur tutup (listrik mati).\n\
- **Storage (SSD/NVMe)** adalah **gudang & kulkas** — kapasitas besar dan permanen.\n\
- Di dalam RAM ada dua rak: **Stack** (tumpukan piring rapi, ukuran pasti, super cepat) dan **Heap** (area bebas untuk data dinamis yang ukurannya bisa membesar — di Rust dikelola otomatis tanpa Garbage Collector lewat *Ownership*!)."
                .into(),
            experiments: vec![
                "cat /proc/cpuinfo".into(),
                "cat /proc/meminfo".into(),
                "Buka tab Lab Hardware di panel kanan dan rakit ke-4 komponen PC!".into(),
            ],
            hints: vec![
                "Coba ketik `cat /proc/meminfo` di terminal kanan untuk melihat beda Stack, Heap, dan Storage.".into(),
                "Pindah ke tab **Lab Hardware** di kanan atas panel gelap, lalu pilih komponen dan klik slot motherboard yang sesuai.".into(),
                "Cocokkan: CPU -> Socket AM5, RAM -> Slot DIMM DDR5, SSD -> M.2 NVMe, PSU -> ATX 24-Pin.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "m0-q1".into(),
                    prompt: "Saat listrik laptop mati mendadak, data di bagian mana yang langsung hilang?".into(),
                    options: vec![
                        "NVMe SSD (Storage)".into(),
                        "RAM (Memori Utama)".into(),
                        "File yang sudah di-push ke GitHub".into(),
                    ],
                    correct_index: 1,
                    explanation: "Tepat! RAM bersifat volatile (sementara) seperti meja dapur yang dibersihkan saat dapur tutup, sedangkan SSD menyimpan data secara permanen.".into(),
                },
                QuizQuestion {
                    id: "m0-q2".into(),
                    prompt: "Kenapa Stack lebih cepat daripada Heap?".into(),
                    options: vec![
                        "Karena Stack selalu terhubung ke internet".into(),
                        "Karena ukuran data di Stack pasti & tersusun rapi (LIFO), tanpa perlu mencari ruang kosong acak".into(),
                        "Karena Stack ukurannya ratusan gigabyte".into(),
                    ],
                    correct_index: 1,
                    explanation: "Betul! Stack tinggal dorong/ambil dari ujung paling atas (LIFO), sedangkan Heap harus mengalokasikan blok memori dinamis.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m0-hw".into(),
                title: "Nyalakan Mesin Lab PC".into(),
                team: "Hardware".into(),
                xp: 100,
                description: "Selesaikan perakitan 4 komponen di tab Lab Hardware untuk mendapatkan FLAG, lalu kirim lewat kolom Flag atau perintah `submit FLAG{...}`.".into(),
                expected_flag: "FLAG{HARDWARE_PC_MENYALA}".into(),
            }],
        },
        LearningModule {
            id: "modul-1".into(),
            number: 1,
            tier: "TINGKAT 1 · REVIEW SELESAI".into(),
            title: "Domain, IP, DNS & Shared IP".into(),
            subtitle: "Mengulang eksperimen DNS 1.1.1.1, Host Header, dan Error 1003 Cloudflare.".into(),
            mode_tags: vec!["SELESAI".into(), "JARINGAN".into()],
            analogy_md: "Analogi **buku telepon & resepsionis gedung perkantoran**:\n\
- **Domain** (`lab.siberpress.id`) adalah nama perusahaan, **IP Address** (`104.21.40.10`) adalah alamat gedungnya, dan **DNS** (`1.1.1.1`) adalah buku telepon otomatis yang menerjemahkan nama ke alamat.\n\
- Pada **Shared IP** (seperti Cloudflare), satu gedung ditempati ratusan website sekaligus. Jika kamu datang cuma menyebut alamat IP tanpa menyebutkan nama perusahaan (**Host Header**), resepsionis bingung dan menolak (`Error 1003: Direct IP access not allowed`)!"
                .into(),
            experiments: vec![
                "nslookup lab.siberpress.id".into(),
                "curl http://104.21.40.10".into(),
                "curl http://lab.siberpress.id".into(),
            ],
            hints: vec![
                "Mulai dengan `nslookup lab.siberpress.id` dan perhatikan paket UDP port 53 meluncur ke DNS 1.1.1.1.".into(),
                "Coba akses IP langsung dengan `curl http://104.21.40.10` untuk melihat error nyata 1003.".into(),
                "Sekarang akses lewat nama domainnya: `curl http://lab.siberpress.id` agar Host Header terkirim dan Flag muncul!".into(),
            ],
            quizzes: vec![QuizQuestion {
                id: "m1-q1".into(),
                prompt: "Kenapa mengakses IP Cloudflare secara langsung sering memunculkan Error 1003?".into(),
                options: vec![
                    "Karena internet sedang putus".into(),
                    "Karena satu IP dipakai bersama banyak domain (Shared IP) sehingga server butuh Host Header".into(),
                    "Karena browser tidak mendukung angka".into(),
                ],
                correct_index: 1,
                explanation: "Spot on! Tanpa Host Header (nama domain), reverse proxy tidak tahu website mana yang ingin kamu buka di IP bersama tersebut.".into(),
            }],
            flags: vec![FlagMission {
                id: "flag-m1-dns".into(),
                title: "Lolos Host Header Shared IP".into(),
                team: "Network".into(),
                xp: 100,
                description: "Jalankan `curl http://lab.siberpress.id` di terminal untuk mengambil Flag Modul 1.".into(),
                expected_flag: "FLAG{DNS_HOST_HEADER_PAHAM}".into(),
            }],
        },
        LearningModule {
            id: "modul-2".into(),
            number: 2,
            tier: "TINGKAT 1 · FOKUS SAAT INI".into(),
            title: "Port, TCP vs UDP & Firewall".into(),
            subtitle: "Pintu layanan 22, 80, 443, 2220 — Misi Red Team & Blue Team langsung!".into(),
            mode_tags: vec!["RED TEAM".into(), "BLUE TEAM".into(), "VISUAL 2D".into()],
            analogy_md: "Jika **IP Address** adalah alamat sebuah gedung apartemen, maka **Port** adalah **nomor kamarnya**:\n\
- **Port `22`** = pintu servis remote **SSH** (sering digeser ke port lain seperti **`2220`** agar lebih rapi).\n\
- **Port `80`** = loket web biasa (**HTTP**), **Port `443`** = loket web terenkripsi (**HTTPS**).\n\
- **Port `23`** = pintu tua **Telnet** tanpa enkripsi (password terbaca polos — berbahaya!).\n\
- **TCP vs UDP:** **TCP** ibarat kurir paket resmi yang wajib *3-way handshake* (minta tanda tangan, pasti sampai & urut — dipakai Web/SSH). **UDP** ibarat kurir lempar cepat tanpa tanda tangan (super ngebut untuk DNS port 53, game, & live video).\n\
- **Firewall (`ufw`)** adalah **satpam gerbang**: paket **Hijau** diizinkan lewat, **Merah** langsung ditolak (*DROP*), **Kuning** dicatat ke log pengawas (*IDS Alert*)."
                .into(),
            experiments: vec![
                "nc 10.10.2.50 22   (lihat paket MERAH diblokir firewall!)".into(),
                "scan 10.10.2.50    (pindai semua port lab legal)".into(),
                "nc 10.10.2.50 2220 (ambil Flag Red Team)".into(),
                "ufw status         (audit konfigurasi satpam Blue Team)".into(),
                "ufw allow 80/tcp && ufw deny 23/tcp (perbaiki server!)".into(),
            ],
            hints: vec![
                "Red Team: jalankan `scan 10.10.2.50` lalu cari port SSH alternatif bernomor 4 digit yang berwarna hijau.".into(),
                "Red Team: hubungkan ke port SSH alternatif itu memakai `nc 10.10.2.50 2220`.".into(),
                "Blue Team: ketik `ufw allow 80/tcp`, lalu `ufw deny 23/tcp`, lalu uji hasilnya dengan `curl http://10.10.2.50:80`!".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "m2-q1".into(),
                    prompt: "Protokol mana yang melakukan 'jabat tangan' (3-way handshake) untuk menjamin data tiba urut tanpa hilang?".into(),
                    options: vec![
                        "UDP".into(),
                        "TCP".into(),
                        "HTML".into(),
                    ],
                    correct_index: 1,
                    explanation: "Benar! TCP (Transmission Control Protocol) menjamin keandalan dan urutan paket lewat 3-way handshake (SYN -> SYN-ACK -> ACK).".into(),
                },
                QuizQuestion {
                    id: "m2-q2".into(),
                    prompt: "Mengapa seorang Blue Team wajib menutup port 23/tcp (Telnet) di server produksi?".into(),
                    options: vec![
                        "Karena Telnet memakai terlalu banyak warna".into(),
                        "Karena Telnet mengirim username & password secara teks polos (tanpa enkripsi), mudah disadap".into(),
                        "Karena Telnet hanya jalan di Windows".into(),
                    ],
                    correct_index: 1,
                    explanation: "Tepat sekali! Telnet tidak mengenkripsi lalu lintas data, sehingga harus diganti dengan SSH yang terenkripsi.".into(),
                },
                QuizQuestion {
                    id: "m2-q3".into(),
                    prompt: "Saat kita mengetik `ssh -p 2220 user@host`, angka `2220` merujuk ke apa?".into(),
                    options: vec![
                        "Password akun".into(),
                        "Nomor Port TCP tujuan tempat layanan SSH mendengarkan koneksi".into(),
                        "Ukuran RAM server".into(),
                    ],
                    correct_index: 1,
                    explanation: "Mantap! Opsi `-p` memberitahu klien SSH untuk mengetuk 'kamar' port 2220 alih-alih port default 22.".into(),
                },
            ],
            flags: vec![
                FlagMission {
                    id: "flag-m2-red".into(),
                    title: "Red Team: Temukan Pintu SSH Alternatif".into(),
                    team: "Red Team".into(),
                    xp: 150,
                    description: "Pindai target `10.10.2.50` di lab terisolasi dan hubungkan ke port SSH yang terbuka.".into(),
                    expected_flag: "FLAG{PORT_2220_TCP_TERBUKA}".into(),
                },
                FlagMission {
                    id: "flag-m2-blue".into(),
                    title: "Blue Team: Perbaiki Firewall Server".into(),
                    team: "Blue Team".into(),
                    xp: 200,
                    description: "Buka kembali port web `80/tcp`, tutup port Telnet berbahaya `23/tcp`, lalu verifikasi dengan `curl http://10.10.2.50:80`.".into(),
                    expected_flag: "FLAG{BLUE_TEAM_FIREWALL_AMAN}".into(),
                },
            ],
        },
    ]
}
