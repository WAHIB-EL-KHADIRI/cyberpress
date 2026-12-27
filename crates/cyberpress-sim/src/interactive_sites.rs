//! CyberPress v4.0 Interactive View Sites, Per-Task Underscore-Masked Guided Questions,
//! Topic Rewind Recap, and 3-Column Dockable Echo AI Tutor (100% Offline Pure Rust WASM).

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::curriculum::LearningModule;
use crate::labs::{base64_encode, sha256_hex};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GuidedQuestion {
    pub id: String,
    pub module_id: String,
    pub task_num: u8,
    pub prompt: String,
    pub answer_mask: String,
    pub expected_answer: String,
    pub hint: String,
    pub linked_site_id: Option<String>,
    pub xp: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecapQuestion {
    pub id: String,
    pub tier_num: u8,
    pub topic: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub correct_index: usize,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhishingCallout {
    pub num: u8,
    pub zone: String,
    pub title: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PhishingCase {
    pub id: String,
    pub title: String,
    pub from_display: String,
    pub from_real: String,
    pub reply_to: String,
    pub subject: String,
    pub body_lines: Vec<String>,
    pub attachment: String,
    pub techniques: Vec<String>,
    pub callouts: Vec<PhishingCallout>,
    pub flag: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DnsHop {
    pub step: u8,
    pub node: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DnsQueryResult {
    pub fqdn: String,
    pub record_type: String,
    pub cli_nslookup: String,
    pub cli_dig: String,
    pub hops: Vec<DnsHop>,
    pub answers: Vec<String>,
    pub explanation: String,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HttpSimResult {
    pub cli_curl: String,
    pub status_code: u16,
    pub status_text: String,
    pub raw_request: String,
    pub raw_response: String,
    pub security_headers: Vec<String>,
    pub body_preview: String,
    pub set_cookie: Option<String>,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LanSimResult {
    pub mode: String,
    pub title: String,
    pub status_badge: String,
    pub cli_preview: String,
    pub packets_log: Vec<String>,
    pub explanation: String,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForensicsInspectResult {
    pub filename: String,
    pub cli_cmd: String,
    pub terminal_output: String,
    pub metadata_pairs: Vec<(String, String)>,
    pub gps_coords: Option<String>,
    pub gps_location: Option<String>,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CryptoTransformResult {
    pub mode: String,
    pub input_text: String,
    pub output_text: String,
    pub shift_alphabet: String,
    pub explanation: String,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MiniCodeResult {
    pub ok: bool,
    pub lang: String,
    pub stdout: String,
    pub note: String,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EchoReply {
    pub persona_name: String,
    pub mood: String,
    pub message: String,
    pub checklist_tip: String,
    pub suggested_site: Option<String>,
    pub suggested_cmd: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InteractiveSitesSnapshot {
    pub guided_questions: Vec<GuidedQuestion>,
    pub recap_questions: Vec<RecapQuestion>,
    pub phishing_cases: Vec<PhishingCase>,
}

pub fn build_interactive_sites() -> InteractiveSitesSnapshot {
    InteractiveSitesSnapshot {
        guided_questions: default_guided_questions(),
        recap_questions: default_recap_questions(),
        phishing_cases: default_phishing_cases(),
    }
}

pub fn default_guided_questions() -> Vec<GuidedQuestion> {
    vec![
        // Modul 1 — DNS in Detail (terhubung langsung ke View Site: Cara Kerja DNS!)
        GuidedQuestion {
            id: "gq-m1-cname".into(),
            module_id: "modul-1".into(),
            task_num: 2,
            prompt: "Di situs 'Cara Kerja DNS' sebelah kanan, apa target CNAME dari shop.cyberpress.lab?".into(),
            answer_mask: "________.__________.___".into(),
            expected_answer: "cdn-edge.cyberpress.dev".into(),
            hint: "Buka View Site 'Cara Kerja DNS', pilih tipe record 'CNAME', isi subdomain 'shop', lalu klik Kirim Permintaan DNS!".into(),
            linked_site_id: Some("site-dns".into()),
            xp: 25,
        },
        GuidedQuestion {
            id: "gq-m1-mx".into(),
            module_id: "modul-1".into(),
            task_num: 2,
            prompt: "Berapa angka prioritas (priority) untuk MX record domain cyberpress.lab?".into(),
            answer_mask: "__".into(),
            expected_answer: "10".into(),
            hint: "Atur tipe record ke 'MX' dan kosongkan subdomain (atau isi '@'), lalu klik Kirim Permintaan DNS.".into(),
            linked_site_id: Some("site-dns".into()),
            xp: 25,
        },
        GuidedQuestion {
            id: "gq-m1-ip".into(),
            module_id: "modul-1".into(),
            task_num: 2,
            prompt: "Apa alamat IPv4 (A record) untuk www.cyberpress.lab?".into(),
            answer_mask: "___.__.__.__".into(),
            expected_answer: "104.21.40.10".into(),
            hint: "Pilih tipe record 'A' dan isi subdomain 'www' pada situs Cara Kerja DNS.".into(),
            linked_site_id: Some("site-dns".into()),
            xp: 25,
        },
        // Modul 2 — LAN Topologies, MAC Spoofing & Ping (View Site: Topologi LAN & Ping)
        GuidedQuestion {
            id: "gq-m2-star".into(),
            module_id: "modul-2".into(),
            task_num: 2,
            prompt: "Saat 1 kabel diputus pada situs 'Topologi LAN & Ping', topologi mana yang membuat PC lain tetap terhubung?".into(),
            answer_mask: "____".into(),
            expected_answer: "Star".into(),
            hint: "Buka View Site 'Topologi LAN & Ping', uji tombol 'Putus 1 Kabel' pada Bus, Ring, dan Star!".into(),
            linked_site_id: Some("site-lan".into()),
            xp: 25,
        },
        GuidedQuestion {
            id: "gq-m2-ping".into(),
            module_id: "modul-2".into(),
            task_num: 2,
            prompt: "Protokol apa yang digunakan oleh perintah ping untuk mengecek apakah host hidup?".into(),
            answer_mask: "____".into(),
            expected_answer: "ICMP".into(),
            hint: "Jalankan 'Network Ping' ke 8.8.8.8 di View Site 'Topologi LAN & Ping' dan lihat protokol paketnya.".into(),
            linked_site_id: Some("site-lan".into()),
            xp: 25,
        },
        // Modul 3 — HTTP in Detail & Security Headers (View Site: Cara Kerja HTTP)
        GuidedQuestion {
            id: "gq-m3-status".into(),
            module_id: "modul-3".into(),
            task_num: 2,
            prompt: "Kode status HTTP berapa yang muncul saat mengakses /admin TANPA Cookie role=admin?".into(),
            answer_mask: "___".into(),
            expected_answer: "403".into(),
            hint: "Buka View Site 'Cara Kerja HTTP', pilih GET /admin tanpa cookie, lalu klik Kirim Request!".into(),
            linked_site_id: Some("site-http".into()),
            xp: 25,
        },
        GuidedQuestion {
            id: "gq-m3-header".into(),
            module_id: "modul-3".into(),
            task_num: 2,
            prompt: "Header respons HTTP apa yang dipakai server untuk mengirim cookie ke browser?".into(),
            answer_mask: "___-______".into(),
            expected_answer: "Set-Cookie".into(),
            hint: "Lakukan POST /login di View Site 'Cara Kerja HTTP' dan perhatikan Raw HTTP Response header-nya.".into(),
            linked_site_id: Some("site-http".into()),
            xp: 25,
        },
        // Modul 5 — Linux Fundamentals (2-Column Pill Table + Terminal)
        GuidedQuestion {
            id: "gq-m5-pwd".into(),
            module_id: "modul-5".into(),
            task_num: 2,
            prompt: "Perintah Linux 3 huruf apa yang menampilkan lokasi folder tempat kita berada sekarang?".into(),
            answer_mask: "___".into(),
            expected_answer: "pwd".into(),
            hint: "Cek tabel sintaks 2-kolom ber-pill hijau di Task 1/2 — singkatan dari Print Working Directory.".into(),
            linked_site_id: None,
            xp: 25,
        },
        GuidedQuestion {
            id: "gq-m5-append".into(),
            module_id: "modul-5".into(),
            task_num: 2,
            prompt: "Operator shell apa yang menambahkan output ke akhir file TANPA menimpa isi lama?".into(),
            answer_mask: "__".into(),
            expected_answer: ">>".into(),
            hint: "Operator > menimpa file, sedangkan dua tanda panah menambahkan baris baru di akhir.".into(),
            linked_site_id: None,
            xp: 25,
        },
        // Modul 8 — Python Code Runner
        GuidedQuestion {
            id: "gq-m8-py".into(),
            module_id: "modul-8".into(),
            task_num: 2,
            prompt: "Fungsi bawaan Python apa yang dipakai untuk mencetak teks hasil analisis ke layar?".into(),
            answer_mask: "_____".into(),
            expected_answer: "print".into(),
            hint: "Buka View Site 'Kripto & Code Runner', pilih mode Python, lalu klik tombol hijau Run Code!".into(),
            linked_site_id: Some("site-crypto".into()),
            xp: 25,
        },
        // Modul 16 — Cryptography Basics (View Site: Caesar/Hash Playground)
        GuidedQuestion {
            id: "gq-m16-caesar".into(),
            module_id: "modul-16".into(),
            task_num: 2,
            prompt: "Jika teks terenkripsi Caesar 'FBEHUSUHVV' digeser mundur 3 langkah (shift -3), kata apa yang muncul?".into(),
            answer_mask: "__________".into(),
            expected_answer: "CYBERPRESS".into(),
            hint: "Buka View Site 'Kripto & Code Runner', pilih Caesar Decode dengan shift 3 pada 'FBEHUSUHVV'.".into(),
            linked_site_id: Some("site-crypto".into()),
            xp: 30,
        },
        // Modul 17 — Phishing Emails in Action (View Site: Phishing Callout Inspector)
        GuidedQuestion {
            id: "gq-m17-phish".into(),
            module_id: "modul-17".into(),
            task_num: 2,
            prompt: "Pada View Site 'Inspektor Phishing' Kasus 1, domain asli pengirim palsu di balik nama 'Admin Bank Nusantara' adalah?".into(),
            answer_mask: "____-_________.xyz".into(),
            expected_answer: "bank-nusant4ra.xyz".into(),
            hint: "Buka View Site 'Inspektor Phishing' dan klik lingkaran kuning bernomor (1) di baris pengirim!".into(),
            linked_site_id: Some("site-phishing".into()),
            xp: 30,
        },
        // Modul 18 — Digital Forensics EXIF & PDF (View Site: Lab Forensik EXIF/GPS)
        GuidedQuestion {
            id: "gq-m18-pdf".into(),
            module_id: "modul-18".into(),
            task_num: 2,
            prompt: "Siapa nama pembuat (Author) yang tercatat di metadata file ransom-letter.pdf?".into(),
            answer_mask: "____ ______".into(),
            expected_answer: "Kuro Shadow".into(),
            hint: "Buka View Site 'Lab Forensik EXIF/GPS', klik file 'ransom-letter.pdf' untuk menjalankan pdfinfo!".into(),
            linked_site_id: Some("site-forensics".into()),
            xp: 30,
        },
        GuidedQuestion {
            id: "gq-m18-cam".into(),
            module_id: "modul-18".into(),
            task_num: 2,
            prompt: "Model kamera apa yang memotret foto bukti 'bukti-foto.jpg' berdasarkan exiftool?".into(),
            answer_mask: "_____ ___ __".into(),
            expected_answer: "Canon EOS R6".into(),
            hint: "Klik 'bukti-foto.jpg' di View Site 'Lab Forensik EXIF/GPS' untuk membaca Camera Model & GPS!".into(),
            linked_site_id: Some("site-forensics".into()),
            xp: 30,
        },
    ]
}

pub fn default_recap_questions() -> Vec<RecapQuestion> {
    vec![
        RecapQuestion {
            id: "rc-t1-1".into(),
            tier_num: 1,
            topic: "Fondasi & DNS".into(),
            prompt: "Record DNS apa yang mengarahkan sebuah subdomain alias ke nama domain lain (bukan langsung ke IP)?".into(),
            options: vec!["A Record".into(), "CNAME Record".into(), "PTR Record".into()],
            correct_index: 1,
            explanation: "CNAME (Canonical Name) membuat alias domain ke domain tujuan seperti shop.cyberpress.lab -> cdn-edge.cyberpress.dev.".into(),
        },
        RecapQuestion {
            id: "rc-t1-2".into(),
            tier_num: 1,
            topic: "Jaringan & HTTP".into(),
            prompt: "Jika server mengembalikan HTTP 403 Forbidden saat membuka /admin, apa artinya?".into(),
            options: vec![
                "Halaman tidak ada di server".into(),
                "Server paham request-nya, tapi akses ditolak karena kurang izin".into(),
                "Server crash internal 500".into(),
            ],
            correct_index: 1,
            explanation: "403 Forbidden menolak permintaan yang tidak memiliki hak akses (misalnya tanpa Cookie/JWT admin yang sah).".into(),
        },
        RecapQuestion {
            id: "rc-t2-1".into(),
            tier_num: 2,
            topic: "Linux & Shell".into(),
            prompt: "Apa perbedaan utama operator `>` dan `>>` di terminal Linux?".into(),
            options: vec![
                "`>` menimpa seluruh isi file, `>>` menambahkan ke baris akhir".into(),
                "`>` menghapus folder, `>>` menyalin folder".into(),
                "Keduanya identik".into(),
            ],
            correct_index: 0,
            explanation: "Selalu gunakan `>>` saat ingin mencatat log tambahan agar isi file lama tidak terhapus!".into(),
        },
        RecapQuestion {
            id: "rc-t2-2".into(),
            tier_num: 2,
            topic: "Jaringan & LAN".into(),
            prompt: "Kenapa Switch jauh lebih aman dibanding Hub 10Mbps jadul di jaringan kantor?".into(),
            options: vec![
                "Switch hanya meneruskan frame ke MAC Address tujuan, bukan menyiarkannya ke semua port".into(),
                "Hub membutuhkan internet fiber".into(),
                "Switch tidak memakai kabel LAN".into(),
            ],
            correct_index: 0,
            explanation: "Hub melakukan broadcast ke semua port sehingga rentan sniffing; Switch cerdas memakai tabel MAC & VLAN.".into(),
        },
        RecapQuestion {
            id: "rc-t3-1".into(),
            tier_num: 3,
            topic: "Hardware 3D & Cold Boot".into(),
            prompt: "Kenapa di Lab Forensik Disk kita WAJIB memasang Hardware Write-Blocker sebelum mengkloning SSD barang bukti?".into(),
            options: vec![
                "Agar kecepatan USB lebih kencang".into(),
                "Agar OS tidak menulis 1 bit pun yang bisa merusak hash SHA-256 bukti asli".into(),
                "Agar komputer bisa bermain game 3D".into(),
            ],
            correct_index: 1,
            explanation: "Satu perubahan bit saja mengubah total hash SHA-256 sehingga bukti bisa gugur di pengadilan (Chain of Custody).".into(),
        },
        RecapQuestion {
            id: "rc-t4-1".into(),
            tier_num: 4,
            topic: "Rust & WebAssembly".into(),
            prompt: "Mengapa Rust + WebAssembly sangat cocok menjadi otak simulasi lab belajar tanpa batas waktu?".into(),
            options: vec![
                "Berjalan lokal di sandbox browser user (0 biaya VM server, 0 limit jam, memory-safe)".into(),
                "WASM bisa langsung melakukan raw-socket ping bebas ke seluruh internet".into(),
                "Rust membutuhkan Garbage Collector besar di browser".into(),
            ],
            correct_index: 0,
            explanation: "Rust -> WASM ramping, aman memori tanpa GC, dan mengeksekusi simulasi jaringan/shell 100% di browser tanpa antre server!".into(),
        },
        RecapQuestion {
            id: "rc-t5-1".into(),
            tier_num: 5,
            topic: "Kriptografi & Phishing".into(),
            prompt: "Manakah yang merupakan teknik HASHING satu arah yang tepat untuk menyimpan password akun?".into(),
            options: vec!["Base64".into(), "Caesar Cipher".into(), "Argon2id (dengan Salt acak)".into()],
            correct_index: 2,
            explanation: "Base64 hanyalah encoding dan Caesar adalah cipher klasik; Argon2id + salt adalah standar industri untuk password.".into(),
        },
        RecapQuestion {
            id: "rc-t6-1".into(),
            tier_num: 6,
            topic: "Agentic AI & MicroVM".into(),
            prompt: "Apa fungsi utama Inspector Trace & Guardrail pada sistem Agentic AI modern?".into(),
            options: vec![
                "Memeriksa delegasi Sub-Agent & parameter Tool JSON agar Prompt Injection tidak bisa membocorkan rahasia".into(),
                "Menghapus seluruh sistem prompt agar AI bebas".into(),
                "Mengubah AI menjadi database SQL".into(),
            ],
            correct_index: 0,
            explanation: "Guardrail memvalidasi niat dan argumen tool sebelum dieksekusi, mencegah Rogue Agent & data exfiltration.".into(),
        },
    ]
}

pub fn default_phishing_cases() -> Vec<PhishingCase> {
    vec![
        PhishingCase {
            id: "phish-1".into(),
            title: "Kasus 1: Peringatan Rekening Dibekukan (Brand Impersonation)".into(),
            from_display: "Admin Bank Nusantara <security@bank-nusant4ra.xyz>".into(),
            from_real: "security@bank-nusant4ra.xyz".into(),
            reply_to: "collect-otp@promo-cepat.top".into(),
            subject: "[MENDESAK] Akun Anda Dibekukan dalam 15 Menit — Verifikasi Sekarang!".into(),
            body_lines: vec![
                "Nasabah Yth., kami mendeteksi transaksi mencurigakan Rp 18.500.000 pada akun Anda.".into(),
                "Klik tautan verifikasi berikut sebelum rekening dikunci permanen: http://bit.ly/verif-nusant4ra".into(),
                "Atau buka formulir PDF terlampir dan masukkan kode OTP SMS Anda.".into(),
            ],
            attachment: "Formulir_Verifikasi_OTP.pdf.exe (428 KB)".into(),
            techniques: vec![
                "Typosquatting / Spoofed Domain (angka '4' menggantikan 'a')".into(),
                "Urgensi Palsu (ancaman 15 menit agar korban panik)".into(),
                "URL Shortener menyembunyikan domain berbahaya".into(),
                "Ekstensi Ganda Berbahaya (.pdf.exe)".into(),
            ],
            callouts: vec![
                PhishingCallout {
                    num: 1,
                    zone: "Pengirim (From)".into(),
                    title: "Domain Typosquatting: bank-nusant4ra.xyz".into(),
                    detail: "Nama tampilan terlihat resmi, tetapi alamat asli memakai angka '4' dan TLD murah '.xyz', ditambah Reply-To mengarah ke domain asing.".into(),
                },
                PhishingCallout {
                    num: 2,
                    zone: "Subjek & Isi".into(),
                    title: "Rekayasa Sosial Berbasis Panik".into(),
                    detail: "Kalimat 'Dibekukan dalam 15 Menit' dan sapaan generik 'Nasabah Yth.' adalah ciri klasik phishing massal.".into(),
                },
                PhishingCallout {
                    num: 3,
                    zone: "Tautan & Lampiran".into(),
                    title: "Shortlink + Malware Double Extension (.pdf.exe)".into(),
                    detail: "Bank resmi tidak pernah meminta OTP lewat PDF/EXE atau link pemendek bit.ly!".into(),
                },
            ],
            flag: "FLAG{PHISHING_CALLOUT_HUNTER}".into(),
        },
        PhishingCase {
            id: "phish-2".into(),
            title: "Kasus 2: Dokumen Tagihan Vendor (BEC / Invoice Fraud)".into(),
            from_display: "Finance Partner <billing@mitra-logistik-id.co>".into(),
            from_real: "billing@mitra-logistik-id.co".into(),
            reply_to: "finance.director88@gmail.com".into(),
            subject: "Re: Perubahan Rekening Transfer Invoice #INV-2026-991".into(),
            body_lines: vec![
                "Halo Tim Keuangan, mohon transfer invoice bulan ini ke rekening baru kami (terlampir).".into(),
                "Jangan telepon kantor karena nomor kami sedang migrasi, cukup balas email ini.".into(),
            ],
            attachment: "Invoice_991_Macro.docm (185 KB)".into(),
            techniques: vec![
                "Business Email Compromise (BEC) — permintaan ganti rekening mendadak".into(),
                "Reply-To dialihkan ke akun gratis @gmail.com".into(),
                "Melarang verifikasi lewat telepon (anti-out-of-band check)".into(),
                "Lampiran Word berkode Macro (.docm)".into(),
            ],
            callouts: vec![
                PhishingCallout {
                    num: 1,
                    zone: "Reply-To Header".into(),
                    title: "Balasan Diarahkan ke Gmail Pribadi".into(),
                    detail: "Header Reply-To berbeda dari domain perusahaan pengirim — teknik standar penipu BEC untuk membajak percakapan.".into(),
                },
                PhishingCallout {
                    num: 2,
                    zone: "Isi Pesan".into(),
                    title: "Larangan Verifikasi Telepon".into(),
                    detail: "Penyerang sengaja mencegah kamu mengecek ulang ke nomor resmi vendor (out-of-band verification).".into(),
                },
                PhishingCallout {
                    num: 3,
                    zone: "Lampiran".into(),
                    title: "Dokumen Macro Aktif (.docm)".into(),
                    detail: "Ekstensi .docm dapat menjalankan skrip PowerShell tersembunyi jika tombol 'Enable Content' diklik.".into(),
                },
            ],
            flag: "FLAG{PHISHING_CALLOUT_HUNTER}".into(),
        },
    ]
}

/// Interactive `How DNS Works` simulator with CLI-Bridge Mirror (`nslookup` / `dig`).
pub fn simulate_dns_query(record_type: &str, subdomain: &str, domain: &str) -> DnsQueryResult {
    let rtype = record_type.trim().to_uppercase();
    let rtype = if rtype.is_empty() {
        "A".to_string()
    } else {
        rtype
    };
    let dom = if domain.trim().is_empty() {
        "cyberpress.lab".to_string()
    } else {
        domain.trim().to_lowercase()
    };
    let sub = subdomain.trim().to_lowercase();
    let fqdn = if sub.is_empty() || sub == "@" {
        dom.clone()
    } else {
        format!("{sub}.{dom}")
    };

    let cli_nslookup = format!("nslookup -type={rtype} {fqdn}");
    let cli_dig = format!("dig +short {rtype} {fqdn}");

    let hops = vec![
        DnsHop {
            step: 1,
            node: "Laptop Kamu".into(),
            detail: format!("Cek Local DNS Cache (/etc/hosts) untuk {fqdn} ({rtype}) -> MISS"),
        },
        DnsHop {
            step: 2,
            node: "Recursive DNS (1.1.1.1)".into(),
            detail: "Resolver publik menerima permintaan dan menanyakan Root Server.".into(),
        },
        DnsHop {
            step: 3,
            node: "Root (.) -> TLD (.lab)".into(),
            detail: "Root menunjuk TLD .lab -> TLD menunjuk Authoritative NS ns1.cyberpress.lab."
                .into(),
        },
        DnsHop {
            step: 4,
            node: "Authoritative NS".into(),
            detail: format!("Mengembalikan jawaban resmi record {rtype} untuk {fqdn} (TTL 300s)."),
        },
    ];

    let (answers, explanation, unlocked_flag) = match (rtype.as_str(), sub.as_str()) {
        ("CNAME", "shop") => (
            vec!["shop.cyberpress.lab.  300  IN  CNAME  cdn-edge.cyberpress.dev.".into()],
            "CNAME membuat alias 'shop.cyberpress.lab' menunjuk ke server CDN 'cdn-edge.cyberpress.dev'. Masukkan jawaban ini di Soal Task 2!".into(),
            None,
        ),
        ("TXT", "" | "@") => (
            vec![
                "cyberpress.lab.  300  IN  TXT  \"v=spf1 include:cyberpress.lab ~all\"".into(),
                "cyberpress.lab.  300  IN  TXT  \"FLAG{DNS_VIEW_SITE_MASTER}\"".into(),
            ],
            "TXT record dipakai untuk verifikasi domain (SPF/DKIM) dan catatan teks! Kamu menemukan FLAG{DNS_VIEW_SITE_MASTER}!".into(),
            Some("FLAG{DNS_VIEW_SITE_MASTER}".into()),
        ),
        ("MX", "" | "@" | "mail") => (
            vec![
                "cyberpress.lab.  300  IN  MX  10 mail.cyberpress.lab.".into(),
                "cyberpress.lab.  300  IN  MX  20 backup-mail.cyberpress.lab.".into(),
            ],
            "MX (Mail Exchange) memiliki angka prioritas — makin kecil angkanya (10), makin utama server emailnya!".into(),
            None,
        ),
        ("A", "www" | "" | "@") => (
            vec![format!("{fqdn}.  300  IN  A  104.21.40.10")],
            "A record memetakan nama domain langsung ke alamat IPv4 (104.21.40.10).".into(),
            None,
        ),
        ("AAAA", "www" | "" | "@") => (
            vec![format!("{fqdn}.  300  IN  AAAA  2606:4700:3030::6815:280a")],
            "AAAA record memetakan nama domain ke alamat IPv6 128-bit modern.".into(),
            None,
        ),
        _ => (
            vec![format!("NXDOMAIN / Tidak ada record {rtype} khusus untuk '{fqdn}'.")],
            "Coba kombinasi: CNAME + 'shop', MX + '@', A + 'www', atau TXT + '@' (untuk membuka Flag DNS!).".into(),
            None,
        ),
    };

    DnsQueryResult {
        fqdn,
        record_type: rtype,
        cli_nslookup,
        cli_dig,
        hops,
        answers,
        explanation,
        unlocked_flag,
    }
}

/// Interactive `How HTTP Works` & Security Headers Request Builder with `curl` CLI mirror.
pub fn simulate_http_request(
    method: &str,
    path: &str,
    header_key: &str,
    header_val: &str,
    cookie: &str,
) -> HttpSimResult {
    let m = method.trim().to_uppercase();
    let m = if m.is_empty() { "GET".to_string() } else { m };
    let clean_path = if path.trim().starts_with('/') {
        path.trim().to_string()
    } else {
        format!("/{}", path.trim())
    };
    let hk = header_key.trim();
    let hv = header_val.trim();
    let ck = cookie.trim();

    let mut curl_parts = vec![format!("curl -i -X {m}")];
    if !hk.is_empty() && !hv.is_empty() {
        curl_parts.push(format!("-H \"{hk}: {hv}\""));
    }
    if !ck.is_empty() {
        curl_parts.push(format!("-H \"Cookie: {ck}\""));
    }
    curl_parts.push(format!("https://cyberpress.lab{clean_path}"));
    let cli_curl = curl_parts.join(" ");

    let mut req_lines = vec![
        format!("{m} {clean_path} HTTP/1.1"),
        "Host: cyberpress.lab".to_string(),
        "User-Agent: CyberPress-MiniBrowser/4.0".to_string(),
    ];
    if !hk.is_empty() && !hv.is_empty() {
        req_lines.push(format!("{hk}: {hv}"));
    }
    if !ck.is_empty() {
        req_lines.push(format!("Cookie: {ck}"));
    }
    let raw_request = req_lines.join("\n");

    let sec_headers: Vec<String> = vec![
        "Strict-Transport-Security: max-age=31536000; includeSubDomains".into(),
        "Content-Security-Policy: default-src 'self'".into(),
        "X-Content-Type-Options: nosniff".into(),
        "X-Frame-Options: DENY".into(),
    ];

    let (status_code, status_text, set_cookie, body_preview, unlocked_flag) =
        match (m.as_str(), clean_path.as_str()) {
            ("GET", "/") => (
                200,
                "OK",
                None,
                "Selamat datang di Portal Web CyberPress! Coba akses /admin, lakukan POST /login untuk melihat Set-Cookie, atau kirim GET /admin dengan Cookie: role=admin!".into(),
                None,
            ),
            ("POST", "/login") => (
                200,
                "OK",
                Some("session=sp_user_401; role=learner; HttpOnly; SameSite=Strict".into()),
                "{\"ok\":true,\"message\":\"Login berhasil! Perhatikan header Set-Cookie pada respons HTTP di atas.\"}".into(),
                None,
            ),
            ("GET", "/admin") => {
                if ck.to_lowercase().contains("role=admin") {
                    (
                        200,
                        "OK",
                        None,
                        "ACCESS GRANTED (Lab Demo IDOR/Cookie Tampering)! Panel Admin terbuka — FLAG{HTTP_REQUEST_BUILDER_PRO}. Di produksi Rust/Axum, role WAJIB diverifikasi via token terenkripsi/signed session!".into(),
                        Some("FLAG{HTTP_REQUEST_BUILDER_PRO}".into()),
                    )
                } else {
                    (
                        403,
                        "Forbidden",
                        None,
                        "403 Forbidden: Kamu belum memiliki izin admin! (Coba tambahkan Cookie: role=admin untuk menguji bagaimana server memeriksa Cookie header.)".into(),
                        None,
                    )
                }
            }
            ("POST", "/api/users") => (
                201,
                "Created",
                None,
                "{\"status\":\"created\",\"id\":42,\"note\":\"Method POST dipakai untuk mengirim/membuat data baru di server!\"}".into(),
                None,
            ),
            ("GET", "/old-login") => (
                301,
                "Moved Permanently",
                None,
                "Redirect permanen 301 -> Location: /login".into(),
                None,
            ),
            _ => (
                404,
                "Not Found",
                None,
                format!("404 Not Found: Endpoint '{clean_path}' tidak tersedia. Coba '/', '/login' (POST), '/admin', '/api/users' (POST), atau '/old-login'."),
                None,
            ),
        };

    let mut res_lines = vec![
        format!("HTTP/1.1 {status_code} {status_text}"),
        "Server: CyberPress-Axum/4.0".to_string(),
        "Content-Type: text/plain; charset=utf-8".to_string(),
    ];
    for h in &sec_headers {
        res_lines.push(h.clone());
    }
    if let Some(sc) = &set_cookie {
        res_lines.push(format!("Set-Cookie: {sc}"));
    }
    res_lines.push(String::new());
    res_lines.push(body_preview.clone());

    HttpSimResult {
        cli_curl,
        status_code,
        status_text: status_text.into(),
        raw_request,
        raw_response: res_lines.join("\n"),
        security_headers: sec_headers,
        body_preview,
        set_cookie,
        unlocked_flag,
    }
}

/// Interactive `LAN Topologies`, `Free Hotel Wifi (MAC Spoofing)`, & `Network Ping` simulator.
pub fn simulate_lan_site(mode: &str, broken_cable: bool, target: &str) -> LanSimResult {
    match mode {
        "bus" => {
            if broken_cable {
                LanSimResult {
                    mode: "bus".into(),
                    title: "Topologi Bus — Uji Putus Kabel Utama".into(),
                    status_badge: "MATI TOTAL (SINGLE POINT OF FAILURE)".into(),
                    cli_preview: "arp -a  # 0 host terjangkau — backbone terputus!".into(),
                    packets_log: vec![
                        "[TX] PC-1 mengirim frame ke kabel backbone utama...".into(),
                        "[ERR] Kabel backbone putus! Sinyal memantul & seluruh PC-2..PC-4 terputus!".into(),
                    ],
                    explanation: "Kelemahan Topologi Bus: semua perangkat berbagi 1 kabel tulang punggung. Begitu putus di 1 titik, seluruh jaringan lumpuh!".into(),
                    unlocked_flag: None,
                }
            } else {
                LanSimResult {
                    mode: "bus".into(),
                    title: "Topologi Bus — Normal".into(),
                    status_badge: "AKTIF (RAWAN TABRAKAN PAKET)".into(),
                    cli_preview: "ping -c 1 192.168.1.4".into(),
                    packets_log: vec![
                        "[TX] PC-1 -> Backbone -> PC-2, PC-3, PC-4 mendengar frame.".into(),
                        "[OK] PC-4 membalas, tapi trafik tinggi mudah memicu collision.".into(),
                    ],
                    explanation: "Coba aktifkan 'Putus 1 Kabel' untuk melihat mengapa Bus sudah ditinggalkan di kantor modern!".into(),
                    unlocked_flag: None,
                }
            }
        }
        "ring" => {
            if broken_cable {
                LanSimResult {
                    mode: "ring".into(),
                    title: "Topologi Ring — Uji Putus 1 Kabel Cincin".into(),
                    status_badge: "TERPUTUS (LINGKARAN PATAH)".into(),
                    cli_preview: "ping -c 1 192.168.1.3  # Request timed out".into(),
                    packets_log: vec![
                        "[TX] PC-1 meneruskan token searah jarum jam -> PC-2 -> [PUTUS!]".into(),
                        "[ERR] Cincin terbuka! PC-3 dan PC-4 tidak menerima token.".into(),
                    ],
                    explanation: "Pada Ring satu arah, satu kabel putus atau satu PC mati dapat memutus aliran token seluruh cincin.".into(),
                    unlocked_flag: None,
                }
            } else {
                LanSimResult {
                    mode: "ring".into(),
                    title: "Topologi Ring — Normal".into(),
                    status_badge: "AKTIF (ESTAFET TOKEN)".into(),
                    cli_preview: "traceroute 192.168.1.4".into(),
                    packets_log: vec![
                        "[HOP 1] PC-1 -> PC-2 -> PC-3 -> PC-4 (estafet berurutan).".into(),
                        "[OK] Tabrakan paket rendah, tapi rentan saat 1 node/kabel putus.".into(),
                    ],
                    explanation: "Paket berjalan berurutan dari satu komputer ke komputer berikutnya membentuk cincin.".into(),
                    unlocked_flag: None,
                }
            }
        }
        "star" => LanSimResult {
            mode: "star".into(),
            title: "Topologi Star (Switch Pusat) — Tahan Putus Kabel!".into(),
            status_badge: if broken_cable {
                "TETAP HIDUP (ISOLASI PER PORT!)".into()
            } else {
                "OPTIMAL (STANDAR KANTOR MODERN)".into()
            },
            cli_preview: "ping -c 2 192.168.1.3  # 0% packet loss via Switch".into(),
            packets_log: if broken_cable {
                vec![
                    "[WARN] Kabel PC-2 putus -> hanya PC-2 yang offline.".into(),
                    "[OK] Switch tetap meneruskan frame PC-1 <-> PC-3 <-> PC-4 dengan mulus!".into(),
                    "[FLAG] Topologi paling tangguh ditemukan: FLAG{LAN_TOPOLOGY_AND_PING_OK}".into(),
                ]
            } else {
                vec![
                    "[ARP] Switch mencatat MAC Address tiap PC di tabel port-nya.".into(),
                    "[OK] PC-1 mengirim langsung ke PC-3 tanpa mengganggu PC lain! Coba tekan 'Putus 1 Kabel'!".into(),
                ]
            },
            explanation: "Topologi Star dengan Switch adalah standar modern karena kabel putus pada 1 PC tidak mematikan PC lainnya!".into(),
            unlocked_flag: if broken_cable {
                Some("FLAG{LAN_TOPOLOGY_AND_PING_OK}".into())
            } else {
                None
            },
        },
        "wifi" => {
            let mac = target.trim().to_uppercase();
            let spoofed = mac == "AA:BB:CC:11:22:33";
            LanSimResult {
                mode: "wifi".into(),
                title: "Simulasi Free Hotel Wi-Fi (MAC Filtering & Spoofing)".into(),
                status_badge: if spoofed {
                    "TERHUBUNG (MAC SPOOFING TERDEMONSTRASI!)".into()
                } else {
                    "TERBLOKIR CAPTIVE PORTAL".into()
                },
                cli_preview: format!(
                    "ip link set dev wlan0 address {}",
                    if mac.is_empty() {
                        "AA:BB:CC:11:22:33"
                    } else {
                        &mac
                    }
                ),
                packets_log: if spoofed {
                    vec![
                        "[AP] Router Hotel melihat MAC AA:BB:CC:11:22:33 ada di daftar Tamu VIP.".into(),
                        "[INFO] Pelajaran Keamanan: MAC Filtering BUKAN keamanan kuat karena MAC bisa dipalsukan! Wajib pakai WPA3/802.1X.".into(),
                        "[FLAG] FLAG{LAN_TOPOLOGY_AND_PING_OK}".into(),
                    ]
                } else {
                    vec![
                        "[AP] MAC kamu (DE:AD:BE:EF:00:01) tidak terdaftar di daftar VIP (AA:BB:CC:11:22:33).".into(),
                        "[TIP] Coba masukkan MAC VIP 'AA:BB:CC:11:22:33' untuk melihat kelemahan MAC Filtering!".into(),
                    ]
                },
                explanation: "MAC Address diibaratkan sidik jari kartu jaringan, namun sistem operasi mengizinkan perubahan sementara (spoofing) sehingga tidak boleh jadi satu-satunya pertahanan Wi-Fi!".into(),
                unlocked_flag: if spoofed {
                    Some("FLAG{LAN_TOPOLOGY_AND_PING_OK}".into())
                } else {
                    None
                },
            }
        }
        _ => {
            let ip = if target.trim().is_empty() {
                "8.8.8.8".to_string()
            } else {
                target.trim().to_string()
            };
            let is_dns = ip == "8.8.8.8" || ip == "1.1.1.1";
            LanSimResult {
                mode: "ping".into(),
                title: format!("Network Ping (ICMP Echo) -> {ip}"),
                status_badge: "4 PACKETS TRANSMITTED · 0% LOSS".into(),
                cli_preview: format!("ping -c 4 {ip}"),
                packets_log: vec![
                    format!("PING {ip} ({ip}) 56(84) bytes of data."),
                    format!("64 bytes from {ip}: icmp_seq=1 ttl=57 time=12.4 ms"),
                    format!("64 bytes from {ip}: icmp_seq=2 ttl=57 time=11.9 ms"),
                    format!("64 bytes from {ip}: icmp_seq=3 ttl=57 time=12.1 ms"),
                    if is_dns {
                        "--- ICMP Echo Reply SUKSES! FLAG{LAN_TOPOLOGY_AND_PING_OK} ---".into()
                    } else {
                        "--- Ping selesai! Coba ping ke 8.8.8.8 atau 1.1.1.1 untuk membuka Flag! ---".into()
                    },
                ],
                explanation: "Ping memakai protokol ICMP (Echo Request -> Echo Reply) untuk mengukur apakah host hidup dan seberapa cepat latensinya (ms).".into(),
                unlocked_flag: if is_dns {
                    Some("FLAG{LAN_TOPOLOGY_AND_PING_OK}".into())
                } else {
                    None
                },
            }
        }
    }
}

/// Interactive `Digital Forensics EXIF/PDF + GPS` inspector (pure Rust WASM).
pub fn simulate_forensics_inspect(filename: &str) -> ForensicsInspectResult {
    match filename.trim() {
        "ransom-letter.pdf" => ForensicsInspectResult {
            filename: "ransom-letter.pdf".into(),
            cli_cmd: "pdfinfo ransom-letter.pdf".into(),
            terminal_output: "Title:          Catatan Tebusan Kucing Lab\nAuthor:         Kuro Shadow\nCreator:        LibreOffice Writer 7.6\nProducer:       CyberPDF Engine\nCreationDate:   Sat Dec 26 21:14:05 2026 WIB\nPages:          1\nEncrypted:      no".into(),
            metadata_pairs: vec![
                ("Author".into(), "Kuro Shadow".into()),
                ("Creator".into(), "LibreOffice Writer 7.6".into()),
                ("CreationDate".into(), "2026-12-26 21:14:05 WIB".into()),
                ("SHA-256".into(), sha256_hex(b"ransom-letter-kuro-shadow")),
            ],
            gps_coords: None,
            gps_location: None,
            unlocked_flag: None,
        },
        "bukti-foto.jpg" => ForensicsInspectResult {
            filename: "bukti-foto.jpg".into(),
            cli_cmd: "exiftool bukti-foto.jpg".into(),
            terminal_output: "File Name                       : bukti-foto.jpg\nCamera Model Name               : Canon EOS R6\nDate/Time Original              : 2026:12:26 20:48:11\nGPS Latitude                    : 6 deg 10' 31.00\" S\nGPS Longitude                   : 106 deg 49' 37.00\" E\nGPS Position                    : 6°10'31\"S 106°49'37\"E (Monas, Jakarta Pusat)\nEvidence Flag                   : FLAG{FORENSIK_EXIF_GPS_TERLACAK}".into(),
            metadata_pairs: vec![
                ("Camera Model Name".into(), "Canon EOS R6".into()),
                ("Date/Time Original".into(), "2026:12:26 20:48:11".into()),
                ("GPS Position".into(), "6°10'31\"S, 106°49'37\"E".into()),
                ("SHA-256".into(), sha256_hex(b"bukti-foto-monas-r6")),
            ],
            gps_coords: Some("-6.1753, 106.8270".into()),
            gps_location: Some("Kawasan Monas, Jakarta Pusat (Terverifikasi dari EXIF GPS!)".into()),
            unlocked_flag: Some("FLAG{FORENSIK_EXIF_GPS_TERLACAK}".into()),
        },
        _ => ForensicsInspectResult {
            filename: "catatan-rahasia.zip".into(),
            cli_cmd: "sha256sum catatan-rahasia.zip && unzip -l catatan-rahasia.zip".into(),
            terminal_output: "Archive:  catatan-rahasia.zip\n  Length      Date    Time    Name\n---------  ---------- -----   ----\n     2048  2026-12-26 21:10   chain_of_custody.txt\n    18420  2026-12-26 21:11   bukti-foto.jpg\nStatus: Integritas hash arsip VALID (0 bit berubah).".into(),
            metadata_pairs: vec![
                ("Arsip".into(), "catatan-rahasia.zip (2 berkas)".into()),
                ("Chain of Custody".into(), "TERSEGEL & TERVERIFIKASI".into()),
                ("SHA-256".into(), sha256_hex(b"catatan-rahasia-zip")),
            ],
            gps_coords: None,
            gps_location: None,
            unlocked_flag: None,
        },
    }
}

/// Interactive Cryptography Playground (Caesar Shift, Base64, SHA-256, XOR).
pub fn simulate_crypto_transform(mode: &str, text: &str, shift: i32) -> CryptoTransformResult {
    let norm_shift = shift.rem_euclid(26) as u8;
    let shifted_alpha: String = (0u8..26)
        .map(|i| (b'A' + ((i + norm_shift) % 26)) as char)
        .collect();

    let (output_text, explanation, unlocked_flag) = match mode {
        "caesar_enc" => {
            let out = caesar_shift(text, norm_shift);
            (
                out,
                format!("Setiap huruf A-Z digeser maju +{norm_shift} posisi (Caesar Cipher klasik)."),
                None,
            )
        }
        "caesar_dec" => {
            let rev = (26 - norm_shift) % 26;
            let out = caesar_shift(text, rev);
            let unlocked = if out.to_uppercase().contains("CYBERPRESS") {
                Some("FLAG{KRIPTO_CIPHER_TERBONGKAR}".into())
            } else {
                None
            };
            (
                out,
                format!("Setiap huruf A-Z digeser mundur -{norm_shift} posisi. Coba dekripsi 'FBEHUSUHVV' dengan shift 3!"),
                unlocked,
            )
        }
        "base64" => (
            base64_encode(text.as_bytes()),
            "Base64 adalah ENCODING (bukan enkripsi!) — siapa pun bisa membaliknya tanpa kunci rahasia.".into(),
            None,
        ),
        "sha256" => (
            sha256_hex(text.as_bytes()),
            "SHA-256 adalah HASHING kriptografi 1 arah (256-bit / 64 karakter hex). Ubah 1 huruf saja, seluruh hash berubah total (avalanche effect)!".into(),
            None,
        ),
        _ => {
            let key = (norm_shift.max(1)) ^ 0x5A;
            let hex: String = text
                .as_bytes()
                .iter()
                .map(|b| format!("{:02x}", b ^ key))
                .collect();
            (
                hex,
                format!("XOR byte-per-byte dengan kunci 0x{key:02x} — operasi dasar di cipher modern & analisis malware!"),
                None,
            )
        }
    };

    CryptoTransformResult {
        mode: mode.into(),
        input_text: text.into(),
        output_text,
        shift_alphabet: shifted_alpha,
        explanation,
        unlocked_flag,
    }
}

fn caesar_shift(text: &str, shift: u8) -> String {
    text.chars()
        .map(|c| {
            if c.is_ascii_uppercase() {
                (b'A' + (((c as u8 - b'A') + shift) % 26)) as char
            } else if c.is_ascii_lowercase() {
                (b'a' + (((c as u8 - b'a') + shift) % 26)) as char
            } else {
                c
            }
        })
        .collect()
}

/// Safe deterministic Mini Code Runner (Python & Rust snippets) inspired by `Python Basics`.
pub fn simulate_mini_code(lang: &str, code: &str) -> MiniCodeResult {
    let mut lines_out = Vec::new();
    let lower = code.to_lowercase();

    if lang == "rust" {
        if !code.contains("fn main") {
            return MiniCodeResult {
                ok: false,
                lang: "rust".into(),
                stdout: "error[E0601]: `main` function not found in crate `cyberpress_snippet`"
                    .into(),
                note: "Setiap program Rust executable wajib memiliki fungsi `fn main() { ... }`!"
                    .into(),
                unlocked_flag: None,
            };
        }
        for line in code.lines() {
            let t = line.trim();
            if let Some(rest) = t.strip_prefix("println!(")
                && let Some(inner) = rest.strip_suffix(");")
            {
                lines_out.push(inner.trim().trim_matches('"').to_string());
            }
        }
        if lines_out.is_empty() {
            lines_out
                .push("(Program Rust terkompilasi bersih tanpa warning — 0 output stdout)".into());
        }
        let has_flag =
            lower.contains("cyberpress") || lower.contains("rust") || lower.contains("hello");
        if has_flag {
            lines_out.push("[OK] Cargo Check + Run Lulus! FLAG{CODE_RUNNER_MINI_OK}".into());
        }
        MiniCodeResult {
            ok: true,
            lang: "rust".into(),
            stdout: lines_out.join("\n"),
            note: "Rust mengecek keamanan tipe & Ownership saat kompilasi sebelum program jalan!"
                .into(),
            unlocked_flag: if has_flag {
                Some("FLAG{CODE_RUNNER_MINI_OK}".into())
            } else {
                None
            },
        }
    } else {
        for line in code.lines() {
            let t = line.trim();
            if let Some(rest) = t.strip_prefix("print(")
                && let Some(inner) = rest.strip_suffix(')')
            {
                lines_out.push(
                    inner
                        .trim()
                        .trim_matches('"')
                        .trim_matches('\'')
                        .to_string(),
                );
            }
        }
        if lower.contains("if ") && lower.contains("else") {
            lines_out.push("[Branching if/else terdeteksi & dievaluasi bersih]".into());
        }
        if lines_out.is_empty() {
            return MiniCodeResult {
                ok: false,
                lang: "python".into(),
                stdout: "Tip: Gunakan print(\"Halo CyberPress!\") untuk mencetak output.".into(),
                note: "Belum ada pemanggilan fungsi print(...) pada skrip Python-mu.".into(),
                unlocked_flag: None,
            };
        }
        lines_out.push("[OK] Python Sandbox Selesai! FLAG{CODE_RUNNER_MINI_OK}".into());
        MiniCodeResult {
            ok: true,
            lang: "python".into(),
            stdout: lines_out.join("\n"),
            note: "Mantap! Di dunia cybersecurity, Python dipakai untuk skrip otomasi recon, parsing log, & uji API.".into(),
            unlocked_flag: Some("FLAG{CODE_RUNNER_MINI_OK}".into()),
        }
    }
}

/// Offline 3-Column Dockable Echo AI Tutor (non-spoiler, 3 personas, task & terminal aware).
pub fn echo_tutor_reply(
    modules: &[LearningModule],
    solved_flags: &BTreeSet<String>,
    module_id: &str,
    persona: &str,
    user_prompt: &str,
    last_cmd: &str,
    last_out: &str,
) -> EchoReply {
    echo_tutor_reply_lang(
        modules,
        solved_flags,
        module_id,
        persona,
        user_prompt,
        last_cmd,
        last_out,
        false,
    )
}

#[allow(clippy::too_many_arguments)]
pub fn echo_tutor_reply_lang(
    modules: &[LearningModule],
    solved_flags: &BTreeSet<String>,
    module_id: &str,
    persona: &str,
    user_prompt: &str,
    last_cmd: &str,
    last_out: &str,
    is_en: bool,
) -> EchoReply {
    let mod_opt = modules.iter().find(|m| m.id == module_id);
    let mod_num = mod_opt.map(|m| m.number).unwrap_or(1);
    let mod_title = if is_en {
        format!("Module {mod_num}")
    } else {
        mod_opt
            .map(|m| format!("Modul {}: {}", m.number, m.title))
            .unwrap_or_else(|| "Ruang Belajar CyberPress".into())
    };

    let (persona_name, tone_prefix) = if is_en {
        match persona {
            "soc" => (
                "Echo · Senior SOC Analyst",
                "SOC briefing received. Follow the logs and evidence first:",
            ),
            "rust" => (
                "Echo · Rust Systems Architect",
                "Let's break this down cleanly with memory-safe thinking:",
            ),
            _ => (
                "Echo · Friendly Mentor",
                "Take it easy — let's walk through this step by step!",
            ),
        }
    } else {
        match persona {
            "soc" => (
                "Echo · Senior SOC Analyst",
                "Laporan SOC diterima. Fokus ke bukti & log dulu:",
            ),
            "rust" => (
                "Echo · Rust Systems Architect",
                "Mari kita bedah secara terstruktur & memory-safe:",
            ),
            _ => (
                "Echo · Mentor Santai",
                "Santai bro, pelan-pelan kita bedah bareng ya!",
            ),
        }
    };

    let suggested_site = match mod_num {
        1 => Some("site-dns".into()),
        2 | 6 => Some("site-lan".into()),
        3 | 4 => Some("site-http".into()),
        8 | 12 | 16 => Some("site-crypto".into()),
        17 => Some("site-phishing".into()),
        18 => Some("site-forensics".into()),
        _ => None,
    };

    let suggested_cmd = mod_opt.and_then(|m| m.experiments.first().cloned());
    let q = user_prompt.trim().to_lowercase();

    let all_done = mod_opt
        .map(|m| m.flags.iter().all(|f| solved_flags.contains(&f.id)))
        .unwrap_or(false);

    if q.contains("review")
        || (all_done && (q.contains("track") || q.contains("benar") || q.contains("right")))
    {
        let solved_in_mod = mod_opt
            .map(|m| {
                m.flags
                    .iter()
                    .filter(|f| solved_flags.contains(&f.id))
                    .count()
            })
            .unwrap_or(0);
        let total_in_mod = mod_opt.map(|m| m.flags.len()).unwrap_or(1);
        return EchoReply {
            persona_name: persona_name.into(),
            mood: "review".into(),
            message: if is_en {
                format!(
                    "{tone_prefix} Performance review for {mod_title}: you have completed {solved_in_mod}/{total_in_mod} flag mission(s). Last recorded command: `{}`.",
                    if last_cmd.is_empty() {
                        "(none yet)"
                    } else {
                        last_cmd
                    }
                )
            } else {
                format!(
                    "{tone_prefix} Review Performa untuk {mod_title}: kamu sudah menyelesaikan {solved_in_mod}/{total_in_mod} misi flag! Perintah terakhir yang tercatat: `{}`.",
                    if last_cmd.is_empty() {
                        "(belum ada perintah)"
                    } else {
                        last_cmd
                    }
                )
            },
            checklist_tip: if all_done {
                if is_en {
                    "This module is 100% COMPLETE! Try a 5-minute Topic Rewind Recap or jump to the next module!".into()
                } else {
                    "Modul ini sudah TUNTAS 100%! Coba kuis kilat Topic Rewind Recap atau lanjut ke modul berikutnya!".into()
                }
            } else if is_en {
                "Fastest path: launch the View Site on the right pane, complete the underscore questions in Task 2, then verify your Flag in Task 4.".into()
            } else {
                "Langkah paling cepat: buka View Site di panel kanan, jawab soal underscore di Task 2, lalu verifikasi Flag di Task 4.".into()
            },
            suggested_site,
            suggested_cmd,
        };
    }

    if q.contains("mentok") || q.contains("stuck") || q.contains("bingung") || q.contains("help") {
        let first_hint = if is_en {
            match suggested_cmd.as_deref() {
                Some(cmd) => format!(
                    "Start in Task 2 and run `{cmd}` (or launch the matching interactive View Site on the right pane) to observe the live output!"
                ),
                None => "Start in Task 2 and test the first experiment command or View Site on the right pane!".into(),
            }
        } else {
            mod_opt
                .and_then(|m| m.hints.first())
                .cloned()
                .unwrap_or_else(|| {
                    "Mulai dari membuka Task 2 dan menjalankan perintah eksperimen pertama.".into()
                })
        };
        return EchoReply {
            persona_name: persona_name.into(),
            mood: "guide".into(),
            message: if is_en {
                format!(
                    "{tone_prefix} Getting stuck in {mod_title} is completely normal! I won't spoil the flag directly, so here is your next best move: {first_hint}"
                )
            } else {
                format!(
                    "{tone_prefix} Wajar banget mentok di {mod_title}! Ingat aku tidak akan membocorkan flag langsung, tapi ini arah tercepatnya: {first_hint}"
                )
            },
            checklist_tip: if is_en {
                "1) Check if Task 2 has a green View Site button -> 2) Compare your terminal output against the underscore format mask!".into()
            } else {
                "1) Cek apakah ada tombol View Site hijau di Task 2 -> 2) Bandingkan output terminalmu dengan format underscore soal!".into()
            },
            suggested_site,
            suggested_cmd,
        };
    }

    if q.contains("track")
        || q.contains("benar")
        || q.contains("right")
        || q.contains("last")
        || q.contains("perintah")
        || q.contains("step")
    {
        let diag = if last_cmd.is_empty() {
            if is_en {
                "You haven't run a terminal command in this session yet. Click one of the experiment chips in Task 2 or open a View Site on the right pane!".to_string()
            } else {
                "Kamu belum mengetik perintah di terminal pada sesi ini. Klik salah satu chip eksperimen di Task 2 atau buka View Site di panel kanan!".to_string()
            }
        } else if last_out.to_lowercase().contains("denied")
            || last_out.to_lowercase().contains("blocked")
            || last_out.to_lowercase().contains("403")
        {
            if is_en {
                format!(
                    "Your last command `{last_cmd}` was blocked/403 — that is NOT a wasted error! It proves the defense layer is active. Inspect firewall rules, permissions, or Cookies/Headers in View Site."
                )
            } else {
                format!(
                    "Perintah terakhir `{last_cmd}` diblokir/403 — itu BUKAN error sia-sia! Justru bukti sistem pertahanan aktif. Cek aturan firewall, izin akses, atau Cookie/Header di View Site."
                )
            }
        } else if is_en {
            format!(
                "You're on the right track! `{last_cmd}` returned valid output. Inspect the banners, numbers, or key fields to answer Task 2 & Task 4."
            )
        } else {
            format!(
                "Jalurmu sudah tepat! Perintah `{last_cmd}` menghasilkan output valid. Sekarang amati banner/angka/teks penting di output tersebut untuk menjawab soal Task 2 & Task 4."
            )
        };
        return EchoReply {
            persona_name: persona_name.into(),
            mood: "check".into(),
            message: format!("{tone_prefix} {diag}"),
            checklist_tip: if is_en {
                "Need a hint on the answer structure? Count the underscores shown inside the question box!".into()
            } else {
                "Kalau butuh melihat struktur jawaban, perhatikan jumlah garis bawah (underscore) pada kotak soal!".into()
            },
            suggested_site,
            suggested_cmd,
        };
    }

    EchoReply {
        persona_name: persona_name.into(),
        mood: "explain".into(),
        message: if is_en {
            format!(
                "{tone_prefix} For {mod_title}, start with the analogy and comparison table in Task 1, then experiment directly in the right pane (Terminal / View Site / 3D Lab). Real errors are your fastest teacher!"
            )
        } else {
            format!(
                "{tone_prefix} Untuk {mod_title}, fokus pahami konsep intinya lewat analogi + Tabel Perbandingan di Task 1, lalu langsung praktik di panel kanan (Terminal / View Site / Lab 3D). Jangan takut melihat error nyata!"
            )
        },
        checklist_tip: if is_en {
            "Click \"I'm stuck!\" for a non-spoiler nudge, or \"Am I on track?\" to review your last terminal command.".into()
        } else {
            "Klik tombol 'Saya mentok!' untuk petunjuk langkah pertama, atau 'Apakah langkahku benar?' untuk memeriksa perintah terakhirmu.".into()
        },
        suggested_site,
        suggested_cmd,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn interactive_view_sites_and_echo_work_deterministically() {
        let snap = build_interactive_sites();
        assert!(snap.guided_questions.len() >= 14);
        assert_eq!(snap.recap_questions.len(), 8);
        assert_eq!(snap.phishing_cases.len(), 2);

        let dns_cname = simulate_dns_query("CNAME", "shop", "cyberpress.lab");
        assert!(dns_cname.answers[0].contains("cdn-edge.cyberpress.dev"));
        let dns_txt = simulate_dns_query("TXT", "@", "cyberpress.lab");
        assert_eq!(
            dns_txt.unlocked_flag.as_deref(),
            Some("FLAG{DNS_VIEW_SITE_MASTER}")
        );

        let http_403 = simulate_http_request("GET", "/admin", "", "", "");
        assert_eq!(http_403.status_code, 403);
        let http_200 = simulate_http_request("GET", "/admin", "", "", "role=admin");
        assert_eq!(http_200.status_code, 200);
        assert_eq!(
            http_200.unlocked_flag.as_deref(),
            Some("FLAG{HTTP_REQUEST_BUILDER_PRO}")
        );

        let lan = simulate_lan_site("star", true, "");
        assert_eq!(
            lan.unlocked_flag.as_deref(),
            Some("FLAG{LAN_TOPOLOGY_AND_PING_OK}")
        );

        let foren = simulate_forensics_inspect("bukti-foto.jpg");
        assert_eq!(
            foren.unlocked_flag.as_deref(),
            Some("FLAG{FORENSIK_EXIF_GPS_TERLACAK}")
        );

        let dec = simulate_crypto_transform("caesar_dec", "FBEHUSUHVV", 3);
        assert_eq!(dec.output_text, "CYBERPRESS");
        assert_eq!(
            dec.unlocked_flag.as_deref(),
            Some("FLAG{KRIPTO_CIPHER_TERBONGKAR}")
        );

        let py = simulate_mini_code("python", "print(\"Halo CyberPress\")");
        assert!(py.ok);
        assert_eq!(
            py.unlocked_flag.as_deref(),
            Some("FLAG{CODE_RUNNER_MINI_OK}")
        );
    }
}
