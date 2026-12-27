//! Offline contextual Mentor (Echo-inspired), Interactive Glossary, Masked Flag Hints,
//! and Achievement Badges — 100% pure Rust WASM with zero API cost or limits.

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::ProgressSnapshot;
use crate::curriculum::LearningModule;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GlossaryEntry {
    pub term: String,
    pub title: String,
    pub summary: String,
    pub analogy: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BadgeInfo {
    pub id: String,
    pub title: String,
    pub icon: String,
    pub description: String,
    pub unlocked: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MentorResponse {
    pub title: String,
    pub advice: String,
    pub suggested_command: Option<String>,
}

/// Mask a flag like `FLAG{PORT_2220_TCP_TERBUKA}` -> `FLAG{****_****_***_*******}`
/// just like TryHackMe's format hint, without ever revealing the secret answer!
pub fn mask_flag_pattern(flag: &str) -> String {
    let Some(inner) = flag.strip_prefix("FLAG{").and_then(|s| s.strip_suffix('}')) else {
        return "FLAG{****}".into();
    };
    let masked: String = inner
        .chars()
        .map(|c| if c == '_' || c == '-' { c } else { '*' })
        .collect();
    format!("FLAG{{{masked}}}")
}

/// Built-in clickable Indonesian technical glossary for Inline Glossary Popovers.
pub fn default_glossary() -> Vec<GlossaryEntry> {
    vec![
        GlossaryEntry {
            term: "RAM".into(),
            title: "RAM (Random Access Memory)".into(),
            summary: "Memori kerja berkecepatan tinggi yang bersifat sementara (hilang saat listrik padam).".into(),
            analogy: "Ibarat meja dapur tempat bahan makanan sedang diracik sebelum masuk kulkas (SSD).".into(),
        },
        GlossaryEntry {
            term: "Stack".into(),
            title: "Memori Stack (LIFO)".into(),
            summary: "Area RAM sangat cepat untuk data berukuran tetap (integer, boolean) dengan urutan masuk-terakhir keluar-pertama.".into(),
            analogy: "Seperti tumpukan piring bersih — ambil dari paling atas, taruh di paling atas.".into(),
        },
        GlossaryEntry {
            term: "Heap".into(),
            title: "Memori Heap".into(),
            summary: "Area RAM dinamis untuk data yang ukurannya bisa membesar/mengecil seperti String dan Vec.".into(),
            analogy: "Seperti ruang gudang yang bisa sewa rak sesuai kebutuhan — di Rust dijaga ketat oleh Ownership.".into(),
        },
        GlossaryEntry {
            term: "DNS".into(),
            title: "DNS (Domain Name System)".into(),
            summary: "Sistem penerjemah nama domain manusia (lab.cyberpress.dev) menjadi IP Address (104.21.40.10) lewat UDP port 53.".into(),
            analogy: "Buku kontak HP raksasa di internet.".into(),
        },
        GlossaryEntry {
            term: "Host Header".into(),
            title: "HTTP Host Header".into(),
            summary: "Header wajib di HTTP yang memberi tahu server Shared IP nama website mana yang kamu tuju.".into(),
            analogy: "Menyebut nama toko spesifik saat masuk ke mal yang punya 1 alamat gedung bersama.".into(),
        },
        GlossaryEntry {
            term: "TCP".into(),
            title: "TCP (Transmission Control Protocol)".into(),
            summary: "Protokol jaringan handal dengan 3-way handshake (SYN, SYN-ACK, ACK) dan pengiriman ulang paket hilang.".into(),
            analogy: "Kurir paket resmi tercatat yang wajib tanda tangan supaya barang pasti sampai utuh.".into(),
        },
        GlossaryEntry {
            term: "UDP".into(),
            title: "UDP (User Datagram Protocol)".into(),
            summary: "Protokol kirim cepat tanpa handshake dan tanpa konfirmasi terima — latensi super rendah.".into(),
            analogy: "Kurir lempar cepat untuk DNS, game online, dan video call.".into(),
        },
        GlossaryEntry {
            term: "Firewall".into(),
            title: "Firewall (UFW)".into(),
            summary: "Sistem penyaring trafik jaringan berdasarkan nomor port, protokol, dan arah (ingress/egress).".into(),
            analogy: "Satpam gerbang gedung yang memegang daftar tamu boleh masuk (ALLOW) atau ditolak (DENY).".into(),
        },
        GlossaryEntry {
            term: "WebSocket".into(),
            title: "WebSocket (HTTP 101)".into(),
            summary: "Koneksi TCP dua arah real-time yang tetap terbuka setelah HTTP Upgrade.".into(),
            analogy: "Panggilan telepon 2 arah dibanding kirim surat bolak-balik (HTTP biasa).".into(),
        },
        GlossaryEntry {
            term: "WASM".into(),
            title: "WebAssembly (WASM)".into(),
            summary: "Format biner super cepat & terisolasi agar kode Rust bisa berjalan langsung di dalam browser.".into(),
            analogy: "Mesin mini Rust yang menumpang aman di dalam tab browser tanpa butuh server mahal.".into(),
        },
        GlossaryEntry {
            term: "Ownership".into(),
            title: "Rust Ownership".into(),
            summary: "Aturan Rust bahwa setiap nilai di Heap memiliki tepat satu pemilik dan dibersihkan otomatis saat keluar scope.".into(),
            analogy: "Buku perpustakaan dengan 1 penanggung jawab jelas — anti bocor memori tanpa Garbage Collector!".into(),
        },
        GlossaryEntry {
            term: "Argon2id".into(),
            title: "Argon2id Password Hashing".into(),
            summary: "Algoritma hashing password modern yang memakai salt dan sengaja memakan RAM (memory-hard) agar tahan brute-force GPU.".into(),
            analogy: "Brankas super tebal yang sengaja memperlambat pencuri penebak PIN.".into(),
        },
        GlossaryEntry {
            term: "SHA-256".into(),
            title: "SHA-256 Cryptographic Hash".into(),
            summary: "Fungsi hash satu arah menghasilkan sidik jari 64 karakter hex — perubahan 1 bit mengubah seluruh hasil.".into(),
            analogy: "Sidik jari digital untuk memastikan keutuhan file atau barang bukti forensik.".into(),
        },
        GlossaryEntry {
            term: "SQL Injection".into(),
            title: "SQL Injection (OWASP A03)".into(),
            summary: "Serangan menyisipkan sintaks SQL berbahaya ke input form ketika query dirakit dengan penggabungan string.".into(),
            analogy: "Tamu menulis perintah rahasia di kertas pesanan makanan sampai koki menuruti perintahnya.".into(),
        },
        GlossaryEntry {
            term: "XSS".into(),
            title: "Cross-Site Scripting (XSS)".into(),
            summary: "Menyisipkan kode JavaScript berbahaya ke halaman web agar dieksekusi di browser pengunjung lain.".into(),
            analogy: "Menempelkan skrip perintah palsu di papan pengumuman umum agar siapa pun yang baca ikut terpengaruh.".into(),
        },
        GlossaryEntry {
            term: "IDOR".into(),
            title: "IDOR (Insecure Direct Object Reference)".into(),
            summary: "Celah kontrol akses di mana mengganti ID di URL langsung membuka data milik pengguna lain.".into(),
            analogy: "Loker hotel yang bisa dibuka hanya dengan mengganti nomor kamar di kunci tanpa dicek resepsionis.".into(),
        },
        GlossaryEntry {
            term: "Write-Blocker".into(),
            title: "Hardware Write-Blocker".into(),
            summary: "Perangkat forensik yang mengizinkan pembacaan disk bukti tetapi memblokir 100% operasi penulisan.".into(),
            analogy: "Etalase kaca museum: boleh difoto detail, mustahil dicoret sedikit pun.".into(),
        },
        GlossaryEntry {
            term: "Firecracker".into(),
            title: "Firecracker MicroVM".into(),
            summary: "Teknologi virtualisasi ringan berbasis Rust yang memberi kernel Linux terpisah per sandbox dengan boot ~125 ms.".into(),
            analogy: "Rumah petak baja terpisah yang langsung jadi dalam sekejap — anti kabur antar tetangga!".into(),
        },
    ]
}

/// Evaluate achievement badges dynamically from student progress.
pub fn compute_badges(modules: &[LearningModule], progress: &ProgressSnapshot) -> Vec<BadgeInfo> {
    let solved = &progress.solved_flags;
    let tier_done = |tier: u8| -> bool {
        let mods: Vec<&LearningModule> = modules.iter().filter(|m| m.tier_num == tier).collect();
        !mods.is_empty()
            && mods
                .iter()
                .all(|m| m.flags.iter().all(|f| solved.contains(&f.id)))
    };

    let hw_flags = [
        "flag-3d-pc",
        "flag-3d-net",
        "flag-3d-rack",
        "flag-3d-forensics",
    ];
    let hw_count = hw_flags.iter().filter(|id| solved.contains(**id)).count();

    vec![
        BadgeInfo {
            id: "badge-first".into(),
            title: "Langkah Pertama".into(),
            icon: "★".into(),
            description: "Membuka Flag pertama atau menjawab 2 kuis benar.".into(),
            unlocked: !solved.is_empty() || progress.solved_quizzes.len() >= 2,
        },
        BadgeInfo {
            id: "badge-coldboot".into(),
            title: "Cold Boot Engineer".into(),
            icon: "⚙".into(),
            description: "Berhasil merakit & booting minimal 1 skenario Lab 3D.".into(),
            unlocked: hw_count >= 1,
        },
        BadgeInfo {
            id: "badge-firewall".into(),
            title: "Penjaga Gerbang".into(),
            icon: "🛡".into(),
            description: "Menuntaskan misi Red Team & Blue Team Modul 2 (Firewall).".into(),
            unlocked: solved.contains("flag-m2-red") && solved.contains("flag-m2-blue"),
        },
        BadgeInfo {
            id: "badge-t2".into(),
            title: "Operator Linux & Git".into(),
            icon: "⌘".into(),
            description: "Menuntaskan seluruh Tingkat 2 (Linux, Wireshark, Git, Python).".into(),
            unlocked: tier_done(2),
        },
        BadgeInfo {
            id: "badge-3d-all".into(),
            title: "Master Lab 3D (4/4)".into(),
            icon: "◈".into(),
            description:
                "Berhasil merakit & menyalakan keempat Lab 3D (PC, Jaringan, Rack, Forensik)."
                    .into(),
            unlocked: hw_count == 4,
        },
        BadgeInfo {
            id: "badge-rust".into(),
            title: "Rustacean WASM".into(),
            icon: "🦀".into(),
            description: "Menuntaskan seluruh Tingkat 4 (Rust, Ownership, WASM, & SQL/Axum)."
                .into(),
            unlocked: tier_done(4),
        },
        BadgeInfo {
            id: "badge-owasp".into(),
            title: "Cyber Defender".into(),
            icon: "🔐".into(),
            description:
                "Menuntaskan seluruh Tingkat 5 (Kripto, OWASP Red+Blue, & Docker/Firecracker)."
                    .into(),
            unlocked: tier_done(5),
        },
        BadgeInfo {
            id: "badge-grandmaster".into(),
            title: "Grandmaster CyberPress".into(),
            icon: "♛".into(),
            description: "Menyelesaikan seluruh 21 Modul dari Nol hingga Produksi v2.0!".into(),
            unlocked: (1..=6).all(tier_done),
        },
    ]
}

/// Contextual offline Mentor coaching based on active module + last command & error output.
pub fn mentor_advice(
    modules: &[LearningModule],
    solved_flags: &BTreeSet<String>,
    module_id: &str,
    last_cmd: &str,
    last_out: &str,
) -> MentorResponse {
    let lower_cmd = last_cmd.to_lowercase();
    let lower_out = last_out.to_lowercase();

    // Context-aware error diagnostics first!
    if lower_out.contains("error 1003") {
        return MentorResponse {
            title: "Kenapa Muncul Error 1003?".into(),
            advice: "Bagus banget kamu lihat error aslinya! IP `104.21.40.10` adalah Shared IP. Saat akses lewat IP polos, tidak ada Host Header sehingga proxy bingung mau buka situs yang mana. Sekarang coba akses pakai nama domain resminya!".into(),
            suggested_command: Some("curl http://lab.cyberpress.dev".into()),
        };
    }

    if lower_out.contains("filtered/blocked")
        && lower_cmd.contains("22")
        && !lower_cmd.contains("2220")
    {
        return MentorResponse {
            title: "Paket Merah Mental di Firewall!".into(),
            advice: "Port 22 (SSH standar) memang sengaja diblokir Firewall UFW supaya terhindar dari brute-force. Coba pindai dulu server `10.10.2.50` untuk mencari pintu SSH alternatif yang terbuka!".into(),
            suggested_command: Some("scan 10.10.2.50".into()),
        };
    }

    if lower_out.contains("filtered/blocked")
        && (lower_cmd.contains("80") || lower_cmd.contains("http://"))
    {
        return MentorResponse {
            title: "Web Port 80 Sedang Salah Blokir".into(),
            advice: "Ini misi Blue Team! Admin sebelumnya tidak sengaja memblokir port 80 dan lupa menutup Telnet 23 yang berbahaya. Perbaiki dua aturan firewall itu lewat `ufw` lalu uji ulang web-nya!".into(),
            suggested_command: Some("ufw deny 23/tcp && ufw allow 80/tcp".into()),
        };
    }

    if lower_out.contains("e0382") {
        return MentorResponse {
            title: "Bedah Error Borrow Checker (E0382)".into(),
            advice: "Error `E0382` terjadi karena kepemilikan (`Ownership`) String sudah pindah (*move*) ke fungsi lain. Solusinya cukup pinjamkan referensi (`&pesan`) bukan memindahkan pemiliknya! Uji versi perbaikannya sekarang:".into(),
            suggested_command: Some("cargo check --fix-borrow".into()),
        };
    }

    if lower_out.contains("tidak dikenal") {
        return MentorResponse {
            title: "Perintah Tidak Dikenal".into(),
            advice: "Tenang, typo itu wajar banget! Ketik `help` untuk daftar perintah lengkap, gunakan tombol `Tab` untuk autocomplete otomatis, atau langsung klik chip eksperimen di Task 2!".into(),
            suggested_command: Some("help".into()),
        };
    }

    if let Some(m) = modules.iter().find(|x| x.id == module_id) {
        let remaining: Vec<&str> = m
            .flags
            .iter()
            .filter(|f| !solved_flags.contains(&f.id))
            .map(|f| f.title.as_str())
            .collect();

        if remaining.is_empty() {
            return MentorResponse {
                title: format!("Modul {} Sudah Tuntas!", m.number),
                advice: "Keren bro! Semua misi di modul ini sudah kamu bereskan. Kamu bisa lanjut ke modul berikutnya atau kembali ke Dashboard untuk melihat jalur belajarmu menyala hijau!".into(),
                suggested_command: None,
            };
        }

        let first_exp = m.experiments.first().cloned();
        let hint = m
            .hints
            .first()
            .cloned()
            .unwrap_or_else(|| "Ikuti langkah Task 1 sampai Task 4 secara berurutan.".into());
        return MentorResponse {
            title: format!("Bimbingan Modul {}: {}", m.number, m.title),
            advice: format!(
                "Misi aktif: {}. Saran langkah awal: {}",
                remaining.join(" · "),
                hint
            ),
            suggested_command: first_exp,
        };
    }

    MentorResponse {
        title: "Mentor CyberPress Siap Membantu".into(),
        advice: "Pilih salah satu modul lalu ikuti Task 1 sampai Task 4. Kalau ketemu error di terminal, klik lagi tombol Mentor ini agar saya jelaskan penyebabnya!".into(),
        suggested_command: Some("help".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn masks_flag_without_leaking_characters() {
        assert_eq!(
            mask_flag_pattern("FLAG{PORT_2220_TCP}"),
            "FLAG{****_****_***}"
        );
        assert!(!default_glossary().is_empty());
    }
}
