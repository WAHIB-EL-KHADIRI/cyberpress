//! Curriculum Tiers 4 to 6: Modul 12 through Modul 20 (Rust/WASM/SQL, Cybersecurity Red & Blue, Produksi).

use crate::curriculum::{FlagMission, LearningModule, QuizQuestion};

pub fn modules_tiers_4_to_6() -> Vec<LearningModule> {
    vec![
        LearningModule {
            id: "modul-12".into(),
            number: 12,
            tier_num: 4,
            tier: "Tingkat 4 · Rust, WASM, Database SQL & Backend".into(),
            title: "Rust Dasar & Cargo Testing".into(),
            subtitle: "`cargo`, immutability, `struct`, `enum`, `match`, `Vec`/`HashMap`, & `cargo test`.".into(),
            mode_tags: vec!["RUST".into(), "CARGO".into(), "TEST".into()],
            analogy_md: "Kenapa platform ini memilih **Rust** sebagai bahasa utama?\n\
                         - **`cargo`** = manajer serba bisa (install pustaka, build, format `rustfmt`, lint `clippy`, sampai uji otomatis `cargo test`).\n\
                         - **Immutable by default**: variabel tidak bisa berubah sembarangan kecuali kamu tulis `mut` — mencegah bug nilai berubah diam-diam.\n\
                         - **`struct` & `enum` + `match`**: kompilator Rust MEMAKSA kamu menangani setiap kemungkinan cabang (tidak ada *null pointer crash* mendadak saat produksi!).".into(),
            experiments: vec![
                "cat project/Cargo.toml".into(),
                "cargo clippy".into(),
                "cargo test".into(),
            ],
            hints: vec![
                "Intip manifes proyek Rust di `cat project/Cargo.toml`.".into(),
                "Jalankan unit test otomatis dengan `cargo test`.".into(),
                "Submit flag yang lulus: `submit FLAG{RUST_CARGO_BASICS_PASS}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q12-1".into(),
                    prompt: "Secara bawaan di Rust, jika kamu menulis `let x = 5;`, apakah nilai `x` bisa langsung diubah jadi `x = 6;`?".into(),
                    options: vec![
                        "Tidak bisa — variabel Rust bersifat immutable kecuali ditambah kata kunci `mut` (`let mut x = 5;`)".into(),
                        "Bisa kapan saja".into(),
                        "Hanya bisa di Windows".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Immutability bawaan membuat kode jauh lebih mudah ditebak dan aman di multi-thread.".into(),
                },
                QuizQuestion {
                    id: "q12-2".into(),
                    prompt: "Alat bawaan ekosistem Rust yang berperan sebagai penguji kualitas & penangkap anti-pattern kode adalah...".into(),
                    options: vec!["cargo clippy".into(), "ping".into(), "nslookup".into()],
                    correct_index: 0,
                    explanation: "Benar! SiberPress sendiri memakai `cargo clippy -- -D warnings` di CI agar 0 warning.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m12-rust".into(),
                title: "Lulus Unit Test Pertama dengan Cargo".into(),
                team: "RUST".into(),
                xp: 100,
                description: "Periksa `project/Cargo.toml` lalu jalankan `cargo test` untuk meluluskan seluruh test dasar.".into(),
                expected_flag: "FLAG{RUST_CARGO_BASICS_PASS}".into(),
            }],
        },
        LearningModule {
            id: "modul-13".into(),
            number: 13,
            tier_num: 4,
            tier: "Tingkat 4 · Rust, WASM, Database SQL & Backend".into(),
            title: "Rust Menengah-Mahir: Ownership & Tokio".into(),
            subtitle: "Ownership, Borrowing (`&` / `&mut`), Lifetimes, `Option`/`Result`, Async `Tokio`, & `tracing`.".into(),
            mode_tags: vec!["OWNERSHIP".into(), "BORROWING".into(), "TOKIO".into()],
            analogy_md: "Analogi **Meminjam Buku Perpustakaan** (biar *Borrow Checker* Rust langsung masuk akal!):\n\
                         - **Ownership (Move)**: Kalau kamu **memberikan** bukumu ke teman, kamu tidak bisa membacanya lagi (`error[E0382]`).\n\
                         - **Immutable Borrow (`&T`)**: Banyak teman boleh ikut **membaca** bukumu bareng-bareng asalkan tidak ada yang mencoret.\n\
                         - **Mutable Borrow (`&mut T`)**: Hanya **1 orang** boleh meminjam untuk mencoret/mengubah pada satu waktu (mencegah *data race*!).\n\
                         - **Async `Tokio`**: pelayan restoran super lincah yang bisa melayani ribuan request serentak tanpa bengong menunggu 1 pesanan selesai.".into(),
            experiments: vec![
                "cat project/src/main.rs".into(),
                "cargo check".into(),
                "rustc --explain E0382".into(),
                "cargo check --fix-borrow".into(),
            ],
            hints: vec![
                "Lihat dulu error nyata Rust `E0382` dengan menjalankan `cargo check`.".into(),
                "Pahami kenapa borrow `&pesan` menyelesaikan errornya lewat `rustc --explain E0382`.".into(),
                "Jalankan `cargo check --fix-borrow` lalu submit `FLAG{RUST_OWNERSHIP_TOKIO_MASTER}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q13-1".into(),
                    prompt: "Apa aturan inti Borrow Checker Rust yang mencegah *data race* sejak waktu kompilasi?".into(),
                    options: vec![
                        "Boleh banyak referensi baca (`&T`) ATAU tepat satu referensi tulis (`&mut T`), tidak boleh bersamaan".into(),
                        "Semua variabel harus berupa String".into(),
                        "Program hanya boleh punya 1 fungsi".into(),
                    ],
                    correct_index: 0,
                    explanation: "Sempurna! Aturan inilah yang membuat Rust bebas memory corruption tanpa Garbage Collector.".into(),
                },
                QuizQuestion {
                    id: "q13-2".into(),
                    prompt: "Tipe apa yang dipakai Rust untuk mengembalikan hasil yang mungkin gagal secara eksplisit (tanpa exception tersembunyi)?".into(),
                    options: vec!["Result<T, E>".into(), "NullPointer".into(), "Boolean saja".into()],
                    correct_index: 0,
                    explanation: "Benar! `Result<T, E>` (dan `Option<T>`) memaksa developer menangani kasus error dengan rapi.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m13-own".into(),
                title: "Taklukkan Error Borrow Checker E0382".into(),
                team: "RUST".into(),
                xp: 120,
                description: "Amati error nyata `E0382` lewat `cargo check`, lalu perbaiki dengan `cargo check --fix-borrow`.".into(),
                expected_flag: "FLAG{RUST_OWNERSHIP_TOKIO_MASTER}".into(),
            }],
        },
        LearningModule {
            id: "modul-14".into(),
            number: 14,
            tier_num: 4,
            tier: "Tingkat 4 · Rust, WASM, Database SQL & Backend".into(),
            title: "Rust -> WebAssembly (WASM) di Browser".into(),
            subtitle: "`wasm-pack`, `wasm-bindgen`, & arsitektur 0 biaya server — rahasia SiberPress tanpa limit!".into(),
            mode_tags: vec!["WASM".into(), "0 LIMIT".into(), "RUST".into()],
            analogy_md: "Kenapa platform lain membatasi jam belajar harian (limit 1 jam/hari)? Karena tiap kali kamu klik *Start Machine*, mereka harus menyewa CPU & RAM server cloud yang mahal!\n\
                         - Dengan **WebAssembly (`WASM`)**, kita mengompilasi kode Rust (`siberpress-sim` + `siberpress-wasm`) menjadi file biner super mungil (~100 KB gzip) yang **berjalan langsung di browser pengguna**.\n\
                         - Hasilnya: **instan 0 detik booting**, **biaya server Rp 0**, **100% terisolasi aman**, dan kamu bebas belajar 24 jam penuh tanpa paywall!".into(),
            experiments: vec![
                "wasm-pack build --target web".into(),
                "inspect devtools wasm".into(),
            ],
            hints: vec![
                "Simulasikan kompilasi Rust ke WebAssembly dengan `wasm-pack build --target web`.".into(),
                "Perhatikan ukuran file `.wasm` dan status `0 raw socket`.".into(),
                "Submit flag WASM-nya: `submit FLAG{RUST_WASM_ZERO_SERVER_COST}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q14-1".into(),
                    prompt: "Apa fungsi crate `wasm-bindgen` saat membangun aplikasi Rust + Web UI?".into(),
                    options: vec![
                        "Menjadi jembatan komunikasi bersih antara fungsi Rust (WASM) dan TypeScript/JavaScript di browser".into(),
                        "Membuat database PostgreSQL otomatis".into(),
                        "Mengganti sistem operasi laptop".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! `wasm-bindgen` membangkitkan glue code JS/TS secara otomatis dari struct Rust kita.".into(),
                },
                QuizQuestion {
                    id: "q14-2".into(),
                    prompt: "Keunggulan utama menjalankan simulasi lab pemula-menengah lewat Rust WASM adalah...".into(),
                    options: vec![
                        "Instan tanpa tunggu VM booting, 0 limit jam, biaya server Rp 0, dan terisolasi di browser".into(),
                        "Bisa mematikan server orang lain".into(),
                        "Ukuran halaman web jadi 500 MB".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Itu fondasi arsitektur hibrida SiberPress.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m14-wasm".into(),
                title: "Kompilasi Rust -> WASM Zero-Cost Sandbox".into(),
                team: "WASM".into(),
                xp: 120,
                description: "Jalankan `wasm-pack build --target web` untuk mengompilasi paket WASM dan membuka flag Modul 14.".into(),
                expected_flag: "FLAG{RUST_WASM_ZERO_SERVER_COST}".into(),
            }],
        },
        LearningModule {
            id: "modul-15".into(),
            number: 15,
            tier_num: 4,
            tier: "Tingkat 4 · Rust, WASM, Database SQL & Backend".into(),
            title: "Database SQL & Backend Rust (Axum)".into(),
            subtitle: "Desain tabel SQL, `sqlx` Prepared Statements, Argon2id Auth, Dynamic Flag & Rate Limit.".into(),
            mode_tags: vec!["SQL".into(), "AXUM".into(), "ARGON2".into()],
            analogy_md: "Saat platform berkembang butuh akun multi-perangkat & leaderboard, kita menambahkan **Backend Rust (`Axum`) + Database SQL (`SQLite -> PostgreSQL` via `sqlx`)**:\n\
                         - **Tabel SQL**: tempat penyimpanan terstruktur seperti lemari arsip berindeks (`users`, `progress`, `audit_logs`).\n\
                         - **Prepared Statement (`sqlx::query!`)**: memisahkan perintah SQL dari input user — obat paling ampuh anti SQL Injection!\n\
                         - **Argon2id**: pengacak password berstandar emas yang tahan serangan GPU.\n\
                         - **Dynamic Flag**: setiap user menerima flag unik agar tidak bisa sekadar copy-paste jawaban orang lain.".into(),
            experiments: vec![
                "sql SHOW TABLES".into(),
                "sql SELECT * FROM users".into(),
                "sql SELECT * FROM progress".into(),
                "sql EXPLAIN PREPARED".into(),
            ],
            hints: vec![
                "Lihat daftar tabel dulu pakai `sql SHOW TABLES` dan intip hash Argon2 di `sql SELECT * FROM users`.".into(),
                "Pelajari cara `sqlx` memblokir SQL Injection lewat `sql EXPLAIN PREPARED`.".into(),
                "Kirim flag backend yang muncul: `submit FLAG{AXUM_SQLX_ARGON2_BACKEND}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q15-1".into(),
                    prompt: "Mengapa password pengguna di tabel `users` wajib di-hash dengan **Argon2id** (bukan disimpan plaintext atau MD5)?".into(),
                    options: vec![
                        "Argon2id bersifat satu arah, pakai salt unik, dan memory-hard sehingga sangat sulit dipecahkan walau database bocor".into(),
                        "Supaya admin bisa membaca password user kapan saja".into(),
                        "Agar database tidak butuh indeks".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Bahkan pemilik server pun tidak boleh bisa membaca password asli pengguna.".into(),
                },
                QuizQuestion {
                    id: "q15-2".into(),
                    prompt: "Apa fungsi *Rate Limiting* pada endpoint login di backend Axum?".into(),
                    options: vec![
                        "Membatasi jumlah percobaan per menit dari 1 IP agar serangan brute-force & spam otomatis ditahan".into(),
                        "Mempercepat animasi CSS".into(),
                        "Menghapus tabel SQL".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Rate limiting adalah garis pertahanan wajib bagi setiap API publik.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m15-sql".into(),
                title: "Audit Skema SQL, Argon2 & Prepared Statement".into(),
                team: "BACKEND".into(),
                xp: 120,
                description: "Eksplorasi tabel `users` & `progress` lalu jalankan `sql EXPLAIN PREPARED`.".into(),
                expected_flag: "FLAG{AXUM_SQLX_ARGON2_BACKEND}".into(),
            }],
        },
        LearningModule {
            id: "modul-16".into(),
            number: 16,
            tier_num: 5,
            tier: "Tingkat 5 · Cybersecurity Menengah hingga Mahir".into(),
            title: "Kriptografi Praktis & Reconnaissance Legal".into(),
            subtitle: "CIA Triad, Hashing SHA-256 vs Enkripsi vs Base64, TLS, & Enumeration legal.".into(),
            mode_tags: vec!["KRIPTO".into(), "SHA-256".into(), "RECON".into()],
            analogy_md: "Tiga pilar utama keamanan informasi disebut **CIA Triad**:\n\
                         - **Confidentiality** (Kerahasiaan -> Enkripsi/TLS), **Integrity** (Keutuhan -> Hash SHA-256), **Availability** (Ketersediaan -> Anti-DDoS/Backup).\n\
                         - **Jangan tertukar 3 istilah ini**:\n\
                           1. **Encoding (`Base64`)** = ubah format tulisan (BUKAN rahasia, siapa saja bisa decode!).\n\
                           2. **Hashing (`SHA-256` / `Argon2`)** = blender satu arah (sidik jari data, mustahil dikembalikan jadi teks asli).\n\
                           3. **Enkripsi (`AES` / `TLS`)** = brankas berkunci (bisa dibuka kembali hanya dengan kunci rahasia).".into(),
            experiments: vec![
                "recon srv-app.local".into(),
                "base64 encode siberpress".into(),
                "base64 decode c2liZXJwcmVzcw==".into(),
                "hash argon2 rahasia123".into(),
                "hash sha256 siberpress".into(),
            ],
            hints: vec![
                "Bedakan `base64 encode/decode` (bisa dibalik) dengan `hash sha256` (satu arah).".into(),
                "Jalankan `recon srv-app.local` dan `hash sha256 siberpress` (dihitung pakai SHA-256 asli di Rust WASM!).".into(),
                "Submit flag kriptografi: `submit FLAG{KRIPTO_SHA256_RECON_LEGAL}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q16-1".into(),
                    prompt: "Apakah **Base64** aman dipakai untuk menyembunyikan password di database?".into(),
                    options: vec![
                        "TIDAK AMAN! Base64 hanyalah encoding tanpa kunci yang bisa langsung di-decode siapa saja".into(),
                        "Sangat aman seperti AES-256".into(),
                        "Aman jika hurufnya kapital semua".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Ini jebakan klasik pemula: Base64 bukan enkripsi dan bukan hashing.".into(),
                },
                QuizQuestion {
                    id: "q16-2".into(),
                    prompt: "Jika 1 huruf saja diubah pada file yang di-hash dengan SHA-256, apa yang terjadi pada output hash-nya?".into(),
                    options: vec![
                        "Seluruh output hash berubah total (efek avalanche) sehingga manipulasi file langsung ketahuan".into(),
                        "Hanya 1 karakter terakhir yang berubah".into(),
                        "Hash tetap sama persis".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Sifat avalanche inilah yang menjaga Integrity (keutuhan) file unduhan dan forensik disk.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m16-crypto".into(),
                title: "Uji Recon Legal, Base64 & SHA-256 Asli".into(),
                team: "SECURITY".into(),
                xp: 120,
                description: "Jalankan `recon srv-app.local`, bedakan Base64 vs Hashing, lalu hitung `hash sha256 siberpress`.".into(),
                expected_flag: "FLAG{KRIPTO_SHA256_RECON_LEGAL}".into(),
            }],
        },
        LearningModule {
            id: "modul-17".into(),
            number: 17,
            tier_num: 5,
            tier: "Tingkat 5 · Cybersecurity Menengah hingga Mahir".into(),
            title: "Web Security & OWASP Top 10".into(),
            subtitle: "SQL Injection, XSS, IDOR — Uji serang Red Team lalu tambal kode Axum sebagai Blue Team!".into(),
            mode_tags: vec!["RED TEAM".into(), "BLUE TEAM".into(), "OWASP".into()],
            analogy_md: "Tiga celah web paling terkenal di **OWASP Top 10** & analoginya:\n\
                         - **SQL Injection (`sqli`)**: tamu menulis instruksi tambahan di formulir pesan makanan sehingga koki menuruti perintah jahatnya -> **Obat**: `sqlx` *Prepared Statements*.\n\
                         - **XSS (`xss`)**: tamu menyelipkan skrip JavaScript ke kolom komentar agar jalan di browser pengunjung lain -> **Obat**: *HTML Escaping* + *Content-Security-Policy* + `HttpOnly` Cookie.\n\
                         - **IDOR (`idor`)**: cukup ganti angka `/invoice/101` jadi `/invoice/102` dan langsung bisa mengintip tagihan orang lain -> **Obat**: selalu verifikasi kepemilikan di backend!".into(),
            experiments: vec![
                "cat /srv/web/app_axum.rs".into(),
                "sqli-test".into(),
                "xss-test".into(),
                "idor-test".into(),
                "patch sqli && patch xss && patch idor".into(),
            ],
            hints: vec![
                "Intip dulu kode rentannya dengan `cat /srv/web/app_axum.rs`.".into(),
                "Red Team: uji minimal 2 celah dengan `sqli-test`, `xss-test`, atau `idor-test` untuk membuka Flag Red Team!".into(),
                "Blue Team: tambal semua 3 celah dengan `patch sqli && patch xss && patch idor` lalu uji ulang `sqli-test`!".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q17-1".into(),
                    prompt: "Cara paling ampuh mencegah SQL Injection di backend Rust (`sqlx`) adalah...".into(),
                    options: vec![
                        "Menggunakan Parameterized / Prepared Statements (`$1`, `?`), bukan menggabung string `format!`".into(),
                        "Mengganti warna tombol login".into(),
                        "Mematikan HTTPS".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Parameterized query memisahkan logika SQL dari data masukan secara mutlak.".into(),
                },
                QuizQuestion {
                    id: "q17-2".into(),
                    prompt: "Jika user A bisa membuka `/api/invoice/102` milik user B hanya dengan mengubah angka di URL, celah itu disebut...".into(),
                    options: vec!["IDOR (Broken Access Control)".into(), "DNS Spoofing".into(), "Stack Overflow".into()],
                    correct_index: 0,
                    explanation: "Tepat! Backend wajib mengecek apakah objek tersebut benar milik user yang sedang login.".into(),
                },
            ],
            flags: vec![
                FlagMission {
                    id: "flag-m17-red".into(),
                    title: "Red Team: Audit Celah OWASP di Lab".into(),
                    team: "RED TEAM".into(),
                    xp: 130,
                    description: "Buktikan minimal 2 kerentanan pada app lab dengan `sqli-test`, `xss-test`, atau `idor-test`.".into(),
                    expected_flag: "FLAG{OWASP_RED_TEAM_AUDIT}".into(),
                },
                FlagMission {
                    id: "flag-m17-blue".into(),
                    title: "Blue Team: Tambal SQLi, XSS & IDOR".into(),
                    team: "BLUE TEAM".into(),
                    xp: 150,
                    description: "Tambal seluruh 3 celah OWASP di backend Axum simulasi memakai perintah `patch`.".into(),
                    expected_flag: "FLAG{OWASP_BLUE_TEAM_PATCHED}".into(),
                },
            ],
        },
        LearningModule {
            id: "modul-18".into(),
            number: 18,
            tier_num: 5,
            tier: "Tingkat 5 · Cybersecurity Menengah hingga Mahir".into(),
            title: "Linux Troubleshooting, Docker & Firecracker".into(),
            subtitle: "SadServers-style fix, `sudo -l` PrivEsc audit, Anti-Crypto-Mining Egress, & Firecracker MicroVM.".into(),
            mode_tags: vec!["BLUE TEAM".into(), "DOCKER".into(), "FIRECRACKER".into()],
            analogy_md: "Saat menjalankan lab mesin nyata di cloud, ancaman terbesar adalah **penumpang gelap** (seperti *crypto-miner* yang menyedot CPU 98% atau upaya kabur dari kontainer):\n\
                         - **Troubleshooting Linux (`ps`, `kill`, `sudo -l`)**: buru proses liar dan jaga prinsip *Least Privilege*.\n\
                         - **Hardened Docker (`bollard`)**: wajib `--cap-drop ALL`, `--read-only`, limit CPU/RAM, auto-shutdown saat idle, plus **Egress Firewall** (memblokir trafik keluar ke pool mining port `3333/tcp`).\n\
                         - **Firecracker MicroVM (berbasis Rust)**: setiap lab mendapat kernel Linux sendiri yang boot dalam ~125 ms — benteng isolasi tingkat tertinggi!".into(),
            experiments: vec![
                "ps".into(),
                "sudo -l".into(),
                "docker-audit".into(),
                "firecracker status".into(),
                "kill 1337 && ufw deny out 3333/tcp && docker-audit --fix".into(),
            ],
            hints: vec![
                "Lihat proses pemakan CPU 98% dengan `ps` dan baca audit kontainer lewat `docker-audit`.".into(),
                "Selesaikan 3 langkah Blue Team: matikan PID `1337`, blokir egress `3333/tcp`, dan perkeras Docker.".into(),
                "Jalankan `kill 1337 && ufw deny out 3333/tcp && docker-audit --fix` lalu submit `FLAG{LINUX_DOCKER_HARDENED}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q18-1".into(),
                    prompt: "Mengapa **Egress Firewall** (memblokir koneksi keluar yang tidak perlu) sangat penting pada server sandbox lab?".into(),
                    options: vec![
                        "Mencegah sandbox disalahgunakan untuk crypto-mining, DDoS keluar, atau mengirim data curian".into(),
                        "Supaya keyboard tidak macet".into(),
                        "Agar CSS berubah warna".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Firewall bukan cuma jaga pintu masuk (ingress), tapi juga wajib mengawasi pintu keluar (egress).".into(),
                },
                QuizQuestion {
                    id: "q18-2".into(),
                    prompt: "Apa keunggulan utama **Firecracker MicroVM** (buatan AWS pakai Rust) dibanding kontainer Docker biasa?".into(),
                    options: vec![
                        "Memberi isolasi hardware KVM & kernel terpisah per lab dengan waktu boot ~125 ms".into(),
                        "Tidak membutuhkan CPU".into(),
                        "Hanya bisa menjalankan HTML".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Isolasi kernel terpisah secara drastis menurunkan risiko container escape.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m18-ops".into(),
                title: "Basmi Rogue Miner & Hardening Container".into(),
                team: "BLUE TEAM".into(),
                xp: 150,
                description: "Matikan proses `1337`, blokir egress mining `3333/tcp`, dan terapkan `docker-audit --fix`.".into(),
                expected_flag: "FLAG{LINUX_DOCKER_HARDENED}".into(),
            }],
        },
        LearningModule {
            id: "modul-19".into(),
            number: 19,
            tier_num: 6,
            tier: "Tingkat 6 · Custom Lab Builder, Local Runner & Produksi".into(),
            title: "Custom Lab Builder & Local Lab Runner".into(),
            subtitle: "Rancang topologi jaringan + misi sendiri, jalankan di Rust WASM, & konsep CLI Local Runner.".into(),
            mode_tags: vec!["BUILDER".into(), "LOCAL CLI".into(), "JSON".into()],
            analogy_md: "Level sejati seorang engineer bukan cuma menyelesaikan soal — tapi **mampu merancang labnya sendiri**:\n\
                         - Buka tab **`CUSTOM LAB BUILDER`** di kanan atas: kamu bisa mendesain topologi jaringan sendiri, memilih port terbuka/tertutup, menetapkan `FLAG{...}` sendiri, lalu klik **Jalankan di Rust WASM**!\n\
                         - Untuk lab mesin Linux nyata offline/gratis di masa depan, **Local Lab Runner (CLI Rust)** mengeksekusi definisi JSON/TOML yang sama langsung di laptop pengguna tanpa sewa cloud mahal.".into(),
            experiments: vec![
                "local-runner check".into(),
            ],
            hints: vec![
                "Coba klik tab **CUSTOM LAB BUILDER** di kanan atas, pilih template, lalu klik **Jalankan di Rust WASM**!".into(),
                "Di terminal, verifikasi integrasi CLI lokal dengan menjalankan `local-runner check`.".into(),
                "Kirim flag-nya: `submit FLAG{CUSTOM_LAB_LOCAL_RUNNER}`.".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q19-1".into(),
                    prompt: "Mengapa format kurikulum & skenario lab sebaiknya disimpan sebagai file teks terstruktur (JSON / TOML / Markdown)?".into(),
                    options: vec![
                        "Mudah dibaca manusia, bisa di-version control di Git, dan bisa langsung dimuat ulang oleh mesin Rust tanpa kompilasi ulang kode".into(),
                        "Supaya tidak bisa dibuka siapa pun".into(),
                        "Karena browser tidak bisa baca teks".into(),
                    ],
                    correct_index: 0,
                    explanation: "Benar! Data-driven architecture membuat ekosistem lab berkembang cepat dan bersih.".into(),
                },
                QuizQuestion {
                    id: "q19-2".into(),
                    prompt: "Apa manfaat utama **Local Lab Runner (CLI Rust)** untuk pengguna level mahir?".into(),
                    options: vec![
                        "Menjalankan lab kontainer/VM nyata secara gratis & offline di mesin lokal pengguna sendiri".into(),
                        "Menghapus koneksi internet selamanya".into(),
                        "Mengganti monitor menjadi 3D".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Beban komputasi lab berat pindah ke mesin pengguna sehingga platform tetap 100% gratis tanpa limit.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m19-builder".into(),
                title: "Aktifkan Custom Lab & Verifikasi Local Runner".into(),
                team: "ARSITEK".into(),
                xp: 150,
                description: "Coba Custom Lab Builder di tab kanan atas dan jalankan `local-runner check` di terminal.".into(),
                expected_flag: "FLAG{CUSTOM_LAB_LOCAL_RUNNER}".into(),
            }],
        },
        LearningModule {
            id: "modul-20".into(),
            number: 20,
            tier_num: 6,
            tier: "Tingkat 6 · Custom Lab Builder, Local Runner & Produksi".into(),
            title: "Rilis Produksi Platform SiberPress v1.0".into(),
            subtitle: "Reverse Proxy HTTPS (Cloudflare/Caddy), Backup DB, Progressive Hints, Legal Disclaimer & Tutor AI.".into(),
            mode_tags: vec!["PRODUKSI".into(), "GRADUATION".into(), "V1.0".into()],
            analogy_md: "Selamat datang di **Modul Terakhir (Modul 20 — Level Mahir)**!\n\
                         Sebelum merilis platform produksi yang tangguh, seorang arsitek selalu memverifikasi **3 Pilar Produksi**:\n\
                         1. **TLS & Reverse Proxy (`tls`)**: HTTPS otomatis lewat Cloudflare Edge / Caddy + header keamanan.\n\
                         2. **Backup & Persistensi (`backup`)**: Auto-save progres + ekspor/impor JSON + backup otomatis database.\n\
                         3. **UX Edukasi & Legal (`hints`)**: Progressive Hints bertingkat, format kurikulum terbuka Markdown/TOML, Legal Disclaimer jelas, & opsional Tutor AI kontekstual yang membimbing tanpa membocorkan jawaban!".into(),
            experiments: vec![
                "cat /opt/siberpress/curriculum.toml".into(),
                "deploy-check tls".into(),
                "deploy-check backup".into(),
                "deploy-check hints".into(),
            ],
            hints: vec![
                "Baca konfigurasi platform di `cat /opt/siberpress/curriculum.toml`.".into(),
                "Jalankan ketiga pemeriksaan rilis: `deploy-check tls`, `deploy-check backup`, dan `deploy-check hints`.".into(),
                "Setelah 3/3 OK, kirim Flag Kelulusan: `submit FLAG{SIBERPRESS_V1_PRODUKSI}`!".into(),
            ],
            quizzes: vec![
                QuizQuestion {
                    id: "q20-1".into(),
                    prompt: "Mengapa platform edukasi cybersecurity WAJIB menyertakan *Legal Disclaimer* dan isolasi sandbox?".into(),
                    options: vec![
                        "Menegaskan batas hukum bahwa seluruh teknik hanya boleh dipraktikkan di lingkungan legal/terisolasi untuk belajar & pertahanan".into(),
                        "Sekadar hiasan footer".into(),
                        "Agar ukuran website jadi lebih besar".into(),
                    ],
                    correct_index: 0,
                    explanation: "Tepat! Etika hukum dan keamanan isolasi adalah standar wajib setiap platform cybersecurity profesional.".into(),
                },
                QuizQuestion {
                    id: "q20-2".into(),
                    prompt: "Peran paling ideal untuk **Tutor AI / MCP kontekstual** dalam platform belajar adalah...".into(),
                    options: vec![
                        "Memberi petunjuk bertahap (Socratic/Progressive Hints) sesuai konteks error pengguna tanpa langsung membocorkan flag".into(),
                        "Langsung mengetik semua jawaban dan flag tanpa pengguna belajar".into(),
                        "Menghapus seluruh progres pengguna".into(),
                    ],
                    correct_index: 0,
                    explanation: "Sempurna! Belajar sejati terjadi saat kamu paham *mengapa* sesuatu gagal dan berhasil memperbaikinya sendiri.".into(),
                },
            ],
            flags: vec![FlagMission {
                id: "flag-m20-prod".into(),
                title: "Sertifikasi Kelulusan SiberPress v1.0".into(),
                team: "GRANDMASTER".into(),
                xp: 200,
                description: "Selesaikan seluruh 3 checklist rilis produksi (`deploy-check tls`, `backup`, & `hints`).".into(),
                expected_flag: "FLAG{SIBERPRESS_V1_PRODUKSI}".into(),
            }],
        },
    ]
}
