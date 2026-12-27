//! Curriculum Tiers 1 to 3: Modul 0 through Modul 11 (Fondasi, Linux/Git/Python, Frontend/3D).

use crate::curriculum::{FlagMission, LearningModule, QuizQuestion};

pub fn modules_tiers_1_to_3() -> Vec<LearningModule> {
    vec![
        LearningModule {
            id: "modul-0".into(),
            number: 0,
            tier_num: 1,
            tier: "Tingkat 1 · Fondasi Komputer, Jaringan & Web".into(),
            title: "Cara Kerja Komputer & Memori".into(),
            subtitle: "CPU, RAM, Storage, Stack vs Heap, dan Kernel OS — jembatan untuk Rust & Docker.".into(),
            mode_tags: vec!["FONDASI".into(), "MEMORI".into(), "LAB 3D".into()],
            analogy_md: "Bayangkan komputer seperti sebuah **dapur restoran**:\n\
                         - **CPU** = Koki yang mengeksekusi resep instruksi sangat cepat.\n\
                         - **RAM** = Meja dapur tempat bahan sedang dimasak (super cepat, tapi hilang saat listrik mati). Di RAM ada **Stack** (tumpukan piring rapi LIFO, ukuran tetap) dan **Heap** (area bebas untuk data berukuran dinamis seperti `String`/`Vec` di Rust).\n\
                         - **Storage (SSD/NVMe)** = Lemari es & gudang permanen.\n\
                         - **Kernel OS** = Kepala dapur yang memisahkan panci tiap program agar tidak saling mengacak memori (dasar isolasi Docker & MicroVM).".into(),
            experiments: vec![
                "cat /proc/cpuinfo".into(),
                "cat /proc/meminfo".into(),
            ],
            hints: vec![
                "Di Linux, info hardware & memori tersimpan di folder virtual `/proc`.".into(),
                "Jalankan `cat /proc/cpuinfo` untuk melihat spesifikasi CPU serta contoh Stack vs Heap.".into(),
                "Salin `FLAG{CPU_RAM_STACK_HEAP}` yang muncul di `/proc/cpuinfo` lalu ketik `submit FLAG{CPU_RAM_STACK_HEAP}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q0-1".into(),
                    prompt: "Jika laptop mati mendadak, data di komponen mana yang langsung hilang?".into(),
                    options: vec!["SSD NVMe".into(), "RAM (Stack & Heap)".into(), "Harddisk eksternal".into()],
                    correct_index: 1,
                    explanation: "Tepat! RAM bersifat volatile (sementara), sedangkan SSD/NVMe menyimpan data permanen.".into(),
                },
                QuizQuestion {
                    id: "q0-2".into(),
                    prompt: "Mengapa Rust memperkenalkan Ownership terutama untuk data di Heap?".into(),
                    options: vec![
                        "Agar memori Heap dibersihkan otomatis tanpa Garbage Collector dan bebas memory leak".into(),
                        "Karena CPU tidak bisa membaca angka integer".into(),
                        "Supaya file HTML lebih kecil".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Ownership Rust memastikan setiap data di Heap punya 1 pemilik jelas dan langsung dibebaskan saat keluar scope.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m0-mem".into(),
                title: "Inspeksi CPU & Memori Virtual Linux".into(),
                team: "FONDASI".into(),
                xp: 50,
                description: "Baca `/proc/cpuinfo` di terminal dan kirim flag memori yang tersembunyi di dalamnya.".into(),
                expected_flag: "FLAG{CPU_RAM_STACK_HEAP}".into(),
            }],
        },
        LearningModule {
            id: "modul-1".into(),
            number: 1,
            tier_num: 1,
            tier: "Tingkat 1 · Fondasi Komputer, Jaringan & Web".into(),
            title: "Domain, IP, DNS & Shared IP".into(),
            subtitle: "Review lulusan Modul 1: DNS 1.1.1.1, Cloudflare Error 1003, Host Header & Not Secure.".into(),
            mode_tags: vec!["REVIEW".into(), "DNS".into(), "VISUAL 2D".into()],
            analogy_md: "Analogi **buku kontak HP & mal besar**:\n\
                         - **Domain** (`lab.cyberpress.dev`) = nama teman yang mudah dihafal; **IP Address** (`104.21.40.10`) = nomor telepon aslinya.\n\
                         - **DNS** (`1.1.1.1` / `8.8.8.8`) = buku telepon raksasa yang menerjemahkan nama domain jadi IP.\n\
                         - **Shared IP & Error 1003** = satu alamat gedung mal dipakai ratusan toko; kalau kamu datang cuma sebut alamat IP tanpa **Host Header** (nama toko), satpam Cloudflare langsung menolak (`Error 1003`) dan browser menampilkan `Not secure` karena sertifikat SSL terbit untuk nama domain, bukan angka IP!".into(),
            experiments: vec![
                "nslookup lab.cyberpress.dev".into(),
                "curl http://104.21.40.10".into(),
                "curl http://lab.cyberpress.dev".into(),
            ],
            hints: vec![
                "Bandingkan hasil mengakses IP langsung vs mengakses lewat nama domain.".into(),
                "Coba `curl http://104.21.40.10` (lihat Error 1003) lalu `curl http://lab.cyberpress.dev`.".into(),
                "Kirim flag yang muncul dari `curl http://lab.cyberpress.dev` dengan `submit FLAG{DNS_HOST_HEADER_PAHAM}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q1-1".into(),
                    prompt: "Mengapa mengakses IP Shared Cloudflare langsung sering memicu Error 1003?".into(),
                    options: vec![
                        "Internet laptop putus".into(),
                        "Satu IP dipakai banyak situs dan tidak ada Host Header nama domain yang dituju".into(),
                        "Browser tidak mendukung IPv4".into(),
                    ],
                    correct_index: 1,
                    explanation: "Tepat! Tanpa Host Header, reverse proxy tidak tahu website mana di balik IP bersama itu yang kamu minta.".into(),
                },
                QuizQuestion {
                    id: "q1-2".into(),
                    prompt: "Mengapa membuka situs lewat IP langsung memunculkan peringatan `Not secure`?".into(),
                    options: vec![
                        "Sertifikat SSL/TLS biasanya diterbitkan untuk nama domain, bukan angka IP".into(),
                        "DNS sedang libur".into(),
                        "Karena port 80 terlalu lambat".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Browser mencocokkan nama domain di address bar dengan Common Name / SAN di sertifikat TLS.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m1-dns".into(),
                title: "Verifikasi DNS & Host Header".into(),
                team: "FONDASI".into(),
                xp: 50,
                description: "Uji error 1003 pada `104.21.40.10`, lalu kirim permintaan valid ke `http://lab.cyberpress.dev`.".into(),
                expected_flag: "FLAG{DNS_HOST_HEADER_PAHAM}".into(),
            }],
        },
        LearningModule {
            id: "modul-2".into(),
            number: 2,
            tier_num: 1,
            tier: "Tingkat 1 · Fondasi Komputer, Jaringan & Web".into(),
            title: "Port, TCP vs UDP & Firewall".into(),
            subtitle: "Pintu layanan 22, 80, 443, 2220, 23 — Misi Red Team & Blue Team langsung!".into(),
            mode_tags: vec!["RED TEAM".into(), "BLUE TEAM".into(), "VISUAL 2D".into()],
            analogy_md: "Jika **IP Address** adalah alamat gedung apartemen, maka **Port** adalah **nomor kamarnya**:\n\
                         - **Port `22` (SSH)** = pintu admin jarak jauh (sering dipindah ke **`2220`** agar aman dari scan massal).\n\
                         - **Port `80` (HTTP)** & **Port `443` (HTTPS)** = loket web biasa vs terenkripsi.\n\
                         - **Port `23` (Telnet)** = pintu jadul tanpa enkripsi (**bahaya**, wajib ditutup!).\n\
                         - **TCP vs UDP**: **TCP** ibarat kurir paket tercatat (*3-way handshake*, urut & pasti sampai); **UDP** ibarat lempar cepat tanpa tanda tangan (dipakai DNS port `53`, game, & live video).\n\
                         - **Firewall (`ufw`)** = satpam gerbang: paket **Hijau** lolos, **Merah** diblokir (*DROP*), **Kuning** memicu alarm log IDS!".into(),
            experiments: vec![
                "ufw status".into(),
                "scan 10.10.2.50".into(),
                "nc 10.10.2.50 22".into(),
                "nc 10.10.2.50 2220".into(),
                "ufw deny 23/tcp && ufw allow 80/tcp && curl http://srv-app.local".into(),
            ],
            hints: vec![
                "Red Team: jalankan `scan 10.10.2.50` untuk melihat port SSH alternatif yang terbuka.".into(),
                "Hubungi port SSH alternatif pakai `nc 10.10.2.50 2220` untuk mendapatkan Flag Red Team.".into(),
                "Blue Team: jalankan `ufw deny 23/tcp`, lalu `ufw allow 80/tcp`, lalu verifikasi dengan `curl http://srv-app.local`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q2-1".into(),
                    prompt: "Mengapa DNS (port 53) dan game online lebih memilih UDP dibanding TCP?".into(),
                    options: vec![
                        "UDP lebih cepat & ringan karena tidak butuh 3-way handshake panjang".into(),
                        "UDP otomatis mengenkripsi semua data dengan AES-256".into(),
                        "TCP tidak bisa dipakai di internet".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! UDP memprioritaskan kecepatan (latensi super rendah) dibanding jaminan urutan ulang paket.".into(),
                },
                QuizQuestion {
                    id: "q2-2".into(),
                    prompt: "Saat admin memperbaiki server (Blue Team), tindakan paling tepat untuk port Telnet 23/tcp adalah...".into(),
                    options: vec![
                        "Membiarkannya terbuka untuk umum".into(),
                        "Menutupnya dengan `ufw deny 23/tcp` karena mengirim password tanpa enkripsi".into(),
                        "Memindahkannya ke port 80".into(),
                    ],
                    correct_index: 1,
                    explanation: "Benar! Telnet mengirim teks polos (plaintext) dan wajib diganti SSH terenkripsi.".into(),
                },
            ],
            flags: vec![
                FlagMission {
                    id: "flag-m2-red".into(),
                    title: "Red Team: Temukan Pintu SSH Alternatif".into(),
                    team: "RED TEAM".into(),
                    xp: 100,
                    description: "Scan `10.10.2.50`, identifikasi port SSH alternatif yang lolos firewall, lalu ambil bannernya dengan `nc`.".into(),
                    expected_flag: "FLAG{PORT_2220_TCP_TERBUKA}".into(),
                },
                FlagMission {
                    id: "flag-m2-blue".into(),
                    title: "Blue Team: Perbaiki Firewall Server".into(),
                    team: "BLUE TEAM".into(),
                    xp: 120,
                    description: "Tutup Telnet `23/tcp`, buka web `80/tcp`, lalu uji ulang `curl http://srv-app.local`.".into(),
                    expected_flag: "FLAG{BLUE_TEAM_FIREWALL_AMAN}".into(),
                },
            ],
        },
        LearningModule {
            id: "modul-3".into(),
            number: 3,
            tier_num: 1,
            tier: "Tingkat 1 · Fondasi Komputer, Jaringan & Web".into(),
            title: "HTTP, HTTPS, Headers & WebSockets".into(),
            subtitle: "Status Code 200/301/403/404/500, Cookies HttpOnly, TLS 1.3, & komunikasi real-time.".into(),
            mode_tags: vec!["WEB".into(), "TLS".into(), "REAL-TIME".into()],
            analogy_md: "**HTTP** ibarat **kirim surat pesanan di restoran**:\n\
                         - **Method**: `GET` (minta menu), `POST` (kirim pesanan baru).\n\
                         - **Status Code**: `200` (beres!), `301` (pindah alamat), `403` (dilarang masuk), `404` (tidak ketemu), `500` (dapur error).\n\
                         - **Cookies (`HttpOnly; Secure; SameSite`)** = gelang tiket masuk agar server tahu kamu sudah login, dan bendera `HttpOnly` mencegah JavaScript jahat (XSS) mencurinya.\n\
                         - **WebSocket (`101 Switching Protocols`)** = telepon dua arah yang terus tersambung (real-time tanpa refresh — dipakai chat, live terminal `xterm.js`, & game!).".into(),
            experiments: vec![
                "cat /var/log/nginx-access.log".into(),
                "curl -v http://srv-app.local:3000/api/status".into(),
                "ws connect ws://srv-app.local:8080/live".into(),
            ],
            hints: vec![
                "Gunakan `curl -v` untuk melihat header respons dan Cookie `HttpOnly` dari server Axum.".into(),
                "Sambungkan koneksi real-time dua arah dengan perintah `ws connect ws://srv-app.local:8080/live`.".into(),
                "Kirim flag yang tampil saat WebSocket tersambung: `submit FLAG{HTTP_TLS_WEBSOCKET_LIVE}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q3-1".into(),
                    prompt: "Apa arti Status Code HTTP `403 Forbidden` dibanding `404 Not Found`?".into(),
                    options: vec![
                        "403 berarti akses ditolak/tidak berizin; 404 berarti alamat/halaman tidak ditemukan".into(),
                        "Keduanya berarti server mati total".into(),
                        "403 berarti sukses login".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! 403 artinya server paham permintaanmu tapi menolak izin; 404 artinya resource tidak ada.".into(),
                },
                QuizQuestion {
                    id: "q3-2".into(),
                    prompt: "Mengapa terminal interaktif di browser memakai WebSocket (kode `101`) dibanding HTTP biasa?".into(),
                    options: vec![
                        "Karena WebSocket menjaga pipa komunikasi 2 arah real-time berlatensi sangat rendah".into(),
                        "Karena HTTP tidak bisa mengirim teks".into(),
                        "Karena WebSocket tidak memakai TCP".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Setiap ketikan keyboard langsung dikirim instan tanpa perlu buka koneksi baru terus-menerus.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m3-http".into(),
                title: "Inspeksi HTTP Headers & WebSocket 101".into(),
                team: "WEB".into(),
                xp: 80,
                description: "Periksa header API Axum lalu buka koneksi WebSocket real-time ke `ws://srv-app.local:8080/live`.".into(),
                expected_flag: "FLAG{HTTP_TLS_WEBSOCKET_LIVE}".into(),
            }],
        },
        LearningModule {
            id: "modul-4".into(),
            number: 4,
            tier_num: 1,
            tier: "Tingkat 1 · Fondasi Komputer, Jaringan & Web".into(),
            title: "Menguasai Chrome DevTools".into(),
            subtitle: "Bedah Elements, Network, Console, Application, Security & filter Wasm langsung.".into(),
            mode_tags: vec!["DEVTOOLS".into(), "WASM".into(), "DEBUG".into()],
            analogy_md: "**Chrome DevTools (`F12`)** adalah **kaca pembesar sinar-X** untuk setiap website yang kamu buka:\n\
                         - **Elements**: mengintip tulang rangka HTML & gaya CSS.\n\
                         - **Network (filter `Wasm` / `Fetch`)**: melihat setiap paket HTTP, API JSON, dan file `.wasm` yang diunduh browser.\n\
                         - **Console**: tempat error JavaScript muncul dan tempat tes skrip cepat.\n\
                         - **Application**: mengecek `localStorage`, Cookies, dan Cache.\n\
                         - **Security**: memverifikasi gembok sertifikat TLS 1.3 situs.".into(),
            experiments: vec![
                "inspect devtools wasm".into(),
                "curl -v http://srv-app.local:3000/api/status".into(),
            ],
            hints: vec![
                "Kamu bisa tekan `F12` di browser sungguhan untuk melihat `cyberpress_wasm_bg.wasm` di tab Network -> Wasm!".into(),
                "Di terminal lab, jalankan `inspect devtools wasm` untuk audit seluruh tab DevTools.".into(),
                "Kirim hasilnya dengan `submit FLAG{DEVTOOLS_INSPECTOR_PRO}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q4-1".into(),
                    prompt: "Tab mana di Chrome DevTools untuk melihat file `.wasm` dan request API yang dikirim halaman web?".into(),
                    options: vec!["Network".into(), "Memory".into(), "Recorder".into()],
                    correct_index: 0,
                    explanation: "Betul! Tab Network merekam semua request termasuk filter khusus `Wasm` dan `Fetch/XHR`.".into(),
                },
                QuizQuestion {
                    id: "q4-2".into(),
                    prompt: "Di mana progres auto-save CyberPress disimpan secara lokal di browser?".into(),
                    options: vec!["Tab Application -> Local Storage".into(), "BIOS Laptop".into(), "DNS 1.1.1.1".into()],
                    correct_index: 0,
                    explanation: "Tepat! `localStorage` tampil rapi di tab Application DevTools.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m4-dt".into(),
                title: "Audit X-Ray DevTools & Binary WASM".into(),
                team: "DEBUG".into(),
                xp: 80,
                description: "Jalankan inspektor DevTools pada mesin CyberPress WASM untuk memverifikasi aset & TLS.".into(),
                expected_flag: "FLAG{DEVTOOLS_INSPECTOR_PRO}".into(),
            }],
        },
        LearningModule {
            id: "modul-5".into(),
            number: 5,
            tier_num: 2,
            tier: "Tingkat 2 · Linux, Alat Jaringan, Git & Python".into(),
            title: "Terminal Linux Dasar-Menengah".into(),
            subtitle: "File, dotfile tersembunyi, `chmod`, `grep`, `find`, pipe `|` & redirect `>`.".into(),
            mode_tags: vec!["LINUX".into(), "SHELL".into(), "PIPE".into()],
            analogy_md: "Di dunia server & cybersecurity, hampir semua server berjalan di **Linux tanpa layar klik (CLI)**.\n\
                         - **File berawalan titik** (`.secret_note`) disembunyikan secara default — tampilkan pakai `ls -la`.\n\
                         - **Izin file (`chmod`)**: mengatur siapa boleh Baca (`r`), Tulis (`w`), & Jalankan (`x`).\n\
                         - **Pipe (`|`)** ibarat **ban berjalan pabrik**: output perintah kiri langsung disuapkan ke perintah kanan, misalnya `cat file | grep FLAG`.\n\
                         - **Redirect (`>` / `>>`)** menyimpan output terminal langsung ke dalam file baru.".into(),
            experiments: vec![
                "ls -la".into(),
                "find /home/student secret".into(),
                "cat /home/student/.secret_note | grep FLAG".into(),
                "mkdir latihan && echo belajar-linux > latihan/note.txt && cat latihan/note.txt".into(),
            ],
            hints: vec![
                "Gunakan `ls -la` di folder home (`/home/student`) untuk melihat file rahasia berawalan titik.".into(),
                "Saring isi file `.secret_note` memakai pipe: `cat /home/student/.secret_note | grep FLAG`.".into(),
                "Kirim flag yang kamu temukan dengan `submit FLAG{LINUX_SHELL_PIPE_MASTER}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q5-1".into(),
                    prompt: "Apa fungsi simbol pipe `|` pada perintah `cat /var/log/auth.log | grep FAILED`?".into(),
                    options: vec![
                        "Menghapus file log secara permanen".into(),
                        "Mengalirkan output `cat` langsung sebagai input untuk disaring `grep`".into(),
                        "Menjalankan dua perintah di komputer berbeda".into(),
                    ],
                    correct_index: 1,
                    explanation: "Tepat! Pipe menyambungkan stdout perintah pertama ke stdin perintah berikutnya.".into(),
                },
                QuizQuestion {
                    id: "q5-2".into(),
                    prompt: "Perintah apa yang membuat skrip `audit.py` bisa dieksekusi langsung?".into(),
                    options: vec!["chmod +x scripts/audit.py".into(), "rm scripts/audit.py".into(), "pwd scripts/audit.py".into()],
                    correct_index: 0,
                    explanation: "Benar! `chmod +x` menambahkan izin execute (`x`) pada file.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m5-linux".into(),
                title: "Temukan Dotfile & Saring dengan Pipe".into(),
                team: "LINUX".into(),
                xp: 90,
                description: "Temukan file tersembunyi di `/home/student`, baca isinya dengan pipe `| grep`, dan submit flag-nya.".into(),
                expected_flag: "FLAG{LINUX_SHELL_PIPE_MASTER}".into(),
            }],
        },
        LearningModule {
            id: "modul-6".into(),
            number: 6,
            tier_num: 2,
            tier: "Tingkat 2 · Linux, Alat Jaringan, Git & Python".into(),
            title: "Alat Jaringan & Analisis Paket".into(),
            subtitle: "`ssh`, `curl`, `ping`, `dig`, `nmap` & membaca paket TCP 3-Way Handshake (`tcpdump`/Wireshark).".into(),
            mode_tags: vec!["JARINGAN".into(), "WIRESHARK".into(), "LEGAL".into()],
            analogy_md: "Sebelum bisa melindungi jaringan, teknisi wajib bisa **mendengar denyut nadi paket** di kabel:\n\
                         - **`ping`** = teriak *\"Halo, masih hidup?\"* lewat protokol ICMP.\n\
                         - **`dig` / `nslookup`** = cek catatan DNS lengkap.\n\
                         - **`nmap` / `scan`** = ketuk pintu port untuk memetakan layanan (WAJIB hanya di lab legal/milik sendiri!).\n\
                         - **`tcpdump` / Wireshark** = CCTV lalu lintas paket yang merekam jabat tangan TCP: `SYN` -> `SYN-ACK` -> `ACK`.".into(),
            experiments: vec![
                "ping 10.10.2.50".into(),
                "dig srv-app.local".into(),
                "tcpdump -i eth0".into(),
            ],
            hints: vec![
                "Coba cek koneksi dengan `ping 10.10.2.50` dan DNS via `dig srv-app.local`.".into(),
                "Jalankan perekam paket `tcpdump -i eth0` untuk menangkap TCP 3-Way Handshake.".into(),
                "Submit flag hasil analisis paket: `submit FLAG{PACKET_ANALYSIS_WIRESHARK}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q6-1".into(),
                    prompt: "Urutan yang benar pada jabat tangan 3 langkah (TCP 3-Way Handshake) adalah...".into(),
                    options: vec!["SYN -> SYN-ACK -> ACK".into(), "ACK -> FIN -> SYN".into(), "GET -> POST -> 200".into()],
                    correct_index: 0,
                    explanation: "Tepat! Klien kirim SYN, server balas SYN-ACK, klien konfirmasi ACK — koneksi TCP resmi terbuka.".into(),
                },
                QuizQuestion {
                    id: "q6-2".into(),
                    prompt: "Aturan emas legalitas menjalankan `nmap` adalah...".into(),
                    options: vec![
                        "Boleh scan situs siapa saja asal malam hari".into(),
                        "Hanya boleh dijalankan pada sistem milik sendiri, lab sandbox, atau target dengan izin tertulis".into(),
                        "Cukup memakai mode incognito".into(),
                    ],
                    correct_index: 1,
                    explanation: "Benar 100%! Etika dan legalitas adalah fondasi mutlak engineer keamanan siber.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m6-pkt".into(),
                title: "Tangkap TCP 3-Way Handshake".into(),
                team: "JARINGAN".into(),
                xp: 90,
                description: "Gunakan `dig` dan `tcpdump -i eth0` di jaringan sandbox untuk menangkap paket TCP & DNS.".into(),
                expected_flag: "FLAG{PACKET_ANALYSIS_WIRESHARK}".into(),
            }],
        },
        LearningModule {
            id: "modul-7".into(),
            number: 7,
            tier_num: 2,
            tier: "Tingkat 2 · Linux, Alat Jaringan, Git & Python".into(),
            title: "Git, GitHub & CI Dasar".into(),
            subtitle: "Branching, staging, commit rapi, `.gitignore`, & GitHub Actions otomatis.".into(),
            mode_tags: vec!["GIT".into(), "GITHUB".into(), "CI/CD".into()],
            analogy_md: "**Git** ibarat **mesin *save-game* profesional** untuk kode program:\n\
                         - **Branch (`git checkout -b`)** = jalur eksperimen terpisah agar cabang utama (`main`) tidak pernah rusak.\n\
                         - **Staging (`git add`)** = keranjang pilihan perubahan sebelum disimpan.\n\
                         - **Commit (`git commit -m`)** = titik simpan permanen dengan catatan sejarah yang jelas.\n\
                         - **GitHub Actions (CI)** = robot penguji otomatis (persis yang mengetes CyberPress Rust + WASM di cloud tanpa bikin laptopmu panas!).".into(),
            experiments: vec![
                "git status".into(),
                "git checkout -b feat/modul7".into(),
                "git add . && git commit -m \"feat: ci\"".into(),
                "git log".into(),
            ],
            hints: vec![
                "Jangan commit langsung ke `main`! Buat branch fitur dulu dengan `git checkout -b feat/modul7`.".into(),
                "Masukkan perubahan ke staging lalu simpan: `git add . && git commit -m \"feat: ci\"`.".into(),
                "Kirim flag CI yang muncul: `submit FLAG{GIT_BRANCH_CI_PRO}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q7-1".into(),
                    prompt: "Mengapa engineer membuat branch fitur (`git checkout -b`) sebelum mengubah kode?".into(),
                    options: vec![
                        "Agar cabang produksi `main` tetap stabil dan perubahan bisa diuji CI dulu lewat Pull Request".into(),
                        "Supaya ukuran file menjadi dua kali lipat".into(),
                        "Karena Git tidak punya cabang `main`".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Branching mencegah kode setengah jadi merusak versi produksi.".into(),
                },
                QuizQuestion {
                    id: "q7-2".into(),
                    prompt: "File apa yang wajib diisi agar file rahasia (`.env`) dan folder build (`target/`, `node_modules/`) tidak ikut terunggah ke GitHub?".into(),
                    options: vec![".gitignore".into(), "README.md".into(), "index.html".into()],
                    correct_index: 0,
                    explanation: "Tepat! `.gitignore` menjaga repo tetap bersih, ringan, dan bebas kebocoran rahasia.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m7-git".into(),
                title: "Alur Branch, Commit & Trigger CI".into(),
                team: "DEVOPS".into(),
                xp: 90,
                description: "Buat branch fitur baru di simulator Git, stage file, dan buat commit bersih agar CI hijau.".into(),
                expected_flag: "FLAG{GIT_BRANCH_CI_PRO}".into(),
            }],
        },
        LearningModule {
            id: "modul-8".into(),
            number: 8,
            tier_num: 2,
            tier: "Tingkat 2 · Linux, Alat Jaringan, Git & Python".into(),
            title: "Python Dasar untuk Otomatisasi & Security".into(),
            subtitle: "Variabel, loop, parsing log SSH brute-force, & skrip otomasi cepat.".into(),
            mode_tags: vec!["PYTHON".into(), "OTOMASI".into(), "LOG".into()],
            analogy_md: "Jika **Rust** adalah mobil balap F1 untuk membangun mesin inti super cepat & aman, maka **Python** adalah **pisau lipat serbaguna** di kantong seorang analis keamanan:\n\
                         - Dalam 10 baris kode Python, kamu bisa menyaring ribuan baris `/var/log/auth.log` dan langsung menemukan IP penyerang *brute-force* dalam hitungan milidetik!\n\
                         - Coba intip kode aslinya di `cat scripts/audit.py` lalu jalankan pakai `python3`.".into(),
            experiments: vec![
                "cat /var/log/auth.log".into(),
                "cat scripts/audit.py".into(),
                "python3 scripts/audit.py".into(),
            ],
            hints: vec![
                "Baca dulu isi log serangan simulasi dengan `cat /var/log/auth.log`.".into(),
                "Jalankan skrip parser Python siap pakai: `python3 scripts/audit.py`.".into(),
                "Submit flag dari hasil skrip: `submit FLAG{PYTHON_LOG_AUTOMATION}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q8-1".into(),
                    prompt: "Mengapa Python sangat populer untuk skrip keamanan siber meski Rust lebih cepat?".into(),
                    options: vec![
                        "Sintaksnya ringkas sehingga skrip parsing log/otomasi bisa ditulis & diuji dalam hitungan menit".into(),
                        "Python tidak butuh CPU".into(),
                        "Rust tidak bisa membaca file teks".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Python unggul di kecepatan menulis skrip sekali pakai; Rust unggul di performa & keamanan sistem produksi.".into(),
                },
                QuizQuestion {
                    id: "q8-2".into(),
                    prompt: "Di `/var/log/auth.log`, baris berulang `FAILED password for root from 203.0.113.42` menandakan indikasi apa?".into(),
                    options: vec![
                        "Percobaan brute-force login SSH dari IP tersebut".into(),
                        "Update kernel Linux berhasil".into(),
                        "Kabel monitor lepas".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Banyak percobaan gagal beruntun dari 1 IP adalah ciri klasik brute-force SSH.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m8-py".into(),
                title: "Deteksi Brute-Force SSH dengan Python".into(),
                team: "OTOMASI".into(),
                xp: 90,
                description: "Periksa `scripts/audit.py` dan jalankan dengan `python3` untuk mengidentifikasi IP penyerang.".into(),
                expected_flag: "FLAG{PYTHON_LOG_AUTOMATION}".into(),
            }],
        },
        LearningModule {
            id: "modul-9".into(),
            number: 9,
            tier_num: 3,
            tier: "Tingkat 3 · Frontend Web, Terminal & Lab 3D".into(),
            title: "Frontend Web Modern & Split View".into(),
            subtitle: "HTML semantik, CSS Grid/Flexbox responsif, TypeScript DOM, `fetch` & JSON.".into(),
            mode_tags: vec!["FRONTEND".into(), "CSS GRID".into(), "TS".into()],
            analogy_md: "Website editorial seperti **CyberPress** ini dibangun dari 3 lapisan yang saling melengkapi:\n\
                         - **HTML Semantik** = struktur kerangka bangunan (`<header>`, `<main>`, `<section>` — ramah screen reader & SEO).\n\
                         - **CSS Grid & Flexbox** = arsitek tata letak: di layar desktop otomatis membagi **Split View 2 kolom**, di layar HP otomatis berubah jadi tab toggle nyaman!\n\
                         - **TypeScript + JSON** = saraf penghubung yang mengobrol dengan mesin Rust WASM & API tanpa salah tipe data.".into(),
            experiments: vec![
                "cat web/index.html".into(),
                "cat web/app.ts".into(),
                "inspect frontend split-view".into(),
            ],
            hints: vec![
                "Intip contoh kode `cat web/index.html` dan `cat web/app.ts`.".into(),
                "Jalankan audit frontend: `inspect frontend split-view`.".into(),
                "Kirim flag yang terbuka: `submit FLAG{FRONTEND_SPLITVIEW_JSON}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q9-1".into(),
                    prompt: "Apa keuntungan TypeScript dibanding JavaScript polos untuk proyek besar?".into(),
                    options: vec![
                        "Menangkap bug salah nama properti/tipe data SEBELUM web dijalankan di browser (`tsc --noEmit`)".into(),
                        "Menghapus kebutuhan CSS".into(),
                        "Membuat internet lebih kencang 10x".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Type checking di waktu kompilasi mencegah banyak error runtime memalukan di produksi.".into(),
                },
                QuizQuestion {
                    id: "q9-2".into(),
                    prompt: "Fitur CSS apa yang mengubah tata letak 2 kolom desktop menjadi 1 kolom rapi di layar HP?".into(),
                    options: vec!["CSS Media Queries (`@media (max-width: 1024px)`)".into(), "HTML `<blink>`".into(), "SQL JOIN".into()],
                    correct_index: 0,
                    explanation: "Tepat! Media Queries mengatur breakpoint responsif antara layar desktop dan mobile.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m9-fe".into(),
                title: "Audit Arsitektur Split View & TypeScript".into(),
                team: "FRONTEND".into(),
                xp: 90,
                description: "Tinjau kode web di `/home/student/web` lalu jalankan `inspect frontend split-view`.".into(),
                expected_flag: "FLAG{FRONTEND_SPLITVIEW_JSON}".into(),
            }],
        },
        LearningModule {
            id: "modul-10".into(),
            number: 10,
            tier_num: 3,
            tier: "Tingkat 3 · Frontend Web, Terminal & Lab 3D".into(),
            title: "Terminal xterm.js & Visualisasi Jaringan 2D".into(),
            subtitle: "Integrasi `xterm.js`, animasi paket real-time SVG, & alasan batasan *raw socket* browser.".into(),
            mode_tags: vec!["XTERM.JS".into(), "SVG 2D".into(), "SANDBOX".into()],
            analogy_md: "Kenapa browser **melarang** website mengirim paket `ping` atau `nmap` sungguhan (*raw socket*)?\n\
                         - Bayangkan kalau sembarang website iklan boleh memindai router Wi-Fi dan CCTV rumahmu diam-diam — gawat kan?! Karena itu browser memagari tab web dalam **Sandbox Ketat**.\n\
                         - **Solusi Arsitektur CyberPress**: **`xterm.js`** menggambar terminal cantik di layar, **SVG 2D** menganimasikan paket Hijau/Merah/Kuning, sementara **Rust -> WASM** menjalankan jaringan virtualnya 100% aman di memori browser!".into(),
            experiments: vec![
                "inspect topology".into(),
                "ws ping".into(),
            ],
            hints: vec![
                "Jalankan `inspect topology` untuk memahami arsitektur sandbox browser vs raw socket.".into(),
                "Uji detak real-time WebSocket dengan `ws ping` sambil lihat paket Hijau meluncur di peta 2D!".into(),
                "Submit flag-nya: `submit FLAG{XTERM_TOPOLOGY_REALTIME}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q10-1".into(),
                    prompt: "Mengapa browser memblokir *raw socket* untuk `ping` atau `nmap` asli dari kode JavaScript/WASM?".into(),
                    options: vec![
                        "Untuk melindungi jaringan lokal (LAN) pengguna agar tidak dipindai diam-diam oleh situs berbahaya".into(),
                        "Karena browser hanya bisa menampilkan gambar hitam putih".into(),
                        "Karena port 53 tidak ada di browser".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Sandbox browser mencegah website asing menyentuh perangkat LAN pribadi pengguna.".into(),
                },
                QuizQuestion {
                    id: "q10-2".into(),
                    prompt: "Di CyberPress, siapa yang memproses perintah seperti `scan` dan `ufw` di dalam browser?".into(),
                    options: vec![
                        "Mesin simulasi Rust yang dikompilasi ke WebAssembly (WASM)".into(),
                        "Server TryHackMe berbayar".into(),
                        "Printer lokal".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Itulah rahasia kenapa CyberPress 100% gratis, instan, dan 0 limit jam harian!".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m10-vis".into(),
                title: "Verifikasi xterm.js & Real-Time Packet Canvas".into(),
                team: "FRONTEND".into(),
                xp: 100,
                description: "Jalankan `inspect topology` dan uji ping WebSocket (`ws ping`) hingga animasi paket lolos.".into(),
                expected_flag: "FLAG{XTERM_TOPOLOGY_REALTIME}".into(),
            }],
        },
        LearningModule {
            id: "modul-11".into(),
            number: 11,
            tier_num: 3,
            tier: "Tingkat 3 · Frontend Web, Terminal & Lab 3D".into(),
            title: "Lab 3D Interaktif Multi-Alat (Three.js)".into(),
            subtitle: "Putar 360°, klik-inspect raycasting, & rakit 4 skenario 3D berbasis konfigurasi Rust JSON!".into(),
            mode_tags: vec!["THREE.JS 3D".into(), "HARDWARE".into(), "4 SKENARIO".into()],
            analogy_md: "Kenapa kita memakai **Three.js** (~140 KB gzip) dipadu **otak validasi Rust WASM** (bukan engine game 5 MB+)?\n\
                         - **Ringan & Cepat Dibuka**: langsung menyala di laptop maupun HP dalam 1 detik!\n\
                         - **Berbasis Konfigurasi Data (JSON/TOML dari Rust)**: satu mesin 3D bisa menampilkan **4 lab berbeda** — **Rakit PC Desktop**, **Jaringan Kantor**, **Server Rack Data Center**, dan **Lab Forensik Disk Write-Blocker**!\n\
                         - Klik tab **`LAB 3D (THREE.JS)`** di panel kanan atas sekarang: putar kameranya dengan drag mouse, pilih komponen, lalu klik langsung slot 3D-nya sampai sistem menyala hijau!".into(),
            experiments: vec![
                "cat /opt/cyberpress/curriculum.toml".into(),
            ],
            hints: vec![
                "Klik tab **LAB 3D (THREE.JS)** di pojok kanan atas untuk masuk ke meja kerja 3D interaktif.".into(),
                "Pilih salah satu komponen di bawah viewport 3D, lalu klik kotak slot yang sesuai di model 3D-nya (bisa diputar 360°!).".into(),
                "Setiap kali 1 skenario 3D terpasang lengkap, lampu LED menyala hijau & Flag langsung otomatis terbuka!".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q11-1".into(),
                    prompt: "Apa fungsi *Raycasting* pada viewport 3D Three.js?".into(),
                    options: vec![
                        "Menembakkan sinar virtual dari posisi kursor mouse untuk mengetahui objek/slot 3D mana yang diklik".into(),
                        "Mengirim paket UDP ke internet".into(),
                        "Mengompres file audio MP3".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Raycasting menghubungkan klik mouse 2D di layar ke koordinat objek 3D di ruang virtual.".into(),
                },
                QuizQuestion {
                    id: "q11-2".into(),
                    prompt: "Dalam Lab Forensik Disk 3D, mengapa Evidence SSD WAJIB melewati Hardware Write-Blocker?".into(),
                    options: vec![
                        "Agar barang bukti hanya bisa dibaca/dikloning tanpa sedikit pun data berubah (menjaga hash SHA-256 tetap sah)".into(),
                        "Agar SSD bisa dipakai main game lebih kencang".into(),
                        "Untuk menghapus seluruh isi disk bukti".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Perubahan 1 bit saja akan mengubah sidik jari SHA-256 dan menggugurkan keabsahan bukti digital.".into(),
                },
            ],
            flags: vec![
                FlagMission {
                    id: "flag-3d-pc".into(),
                    title: "Lab 3D #1: Rakit PC Desktop Ryzen 7".into(),
                    team: "LAB 3D".into(),
                    xp: 120,
                    description: "Pasang ke-5 komponen PC di tab `LAB 3D (THREE.JS)` sampai kipas berputar & sistem menyala.".into(),
                    expected_flag: "FLAG{HARDWARE_PC_RYZEN_MENYALA}".into(),
                },
                FlagMission {
                    id: "flag-3d-net".into(),
                    title: "Lab 3D #2: Rakit Jaringan Kantor".into(),
                    team: "LAB 3D".into(),
                    xp: 120,
                    description: "Susun Modem ISP, Core Router, Firewall UFW, & Managed Switch di skenario Jaringan Kantor 3D.".into(),
                    expected_flag: "FLAG{JARINGAN_KANTOR_TERHUBUNG}".into(),
                },
                FlagMission {
                    id: "flag-3d-rack".into(),
                    title: "Lab 3D #3: Rakit Server Rack 4U Data Center".into(),
                    team: "LAB 3D".into(),
                    xp: 120,
                    description: "Susun UPS di dasar rak, NAS, Server 1U Rust, & Patch Panel di skenario Server Rack 3D.".into(),
                    expected_flag: "FLAG{DATACENTER_RACK_ONLINE}".into(),
                },
                FlagMission {
                    id: "flag-3d-forensics".into(),
                    title: "Lab 3D #4: Rakit Stasiun Forensik Disk".into(),
                    team: "LAB 3D".into(),
                    xp: 120,
                    description: "Pasang Evidence Disk, Write-Blocker, Imaging Dock, & Console di skenario Forensik 3D.".into(),
                    expected_flag: "FLAG{FORENSIK_DISK_HASH_VALID}".into(),
                },
            ],
        },
    ]
}
