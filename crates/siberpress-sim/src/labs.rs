//! Domain-specific pure-Rust lab simulators for Tiers 2-6 (Git, Python, DevTools,
//! Rust/Cargo/WASM, SQL/Axum, Crypto SHA-256/Base64, OWASP Top 10 Red & Blue Team,
//! Linux PrivEsc, Docker Hardening, Firecracker, Local Runner & Production Checks).

use std::collections::BTreeSet;

use crate::network::{PacketEvent, PacketStatus, Protocol};

#[derive(Debug, Clone)]
pub struct GitState {
    pub initialized: bool,
    pub branch: String,
    pub branches: Vec<String>,
    pub staged: Vec<String>,
    pub commits: Vec<(String, String)>,
}

impl Default for GitState {
    fn default() -> Self {
        Self {
            initialized: false,
            branch: "main".into(),
            branches: vec!["main".into()],
            staged: Vec::new(),
            commits: vec![(
                "a1b2c3d".into(),
                "chore: initial SiberPress scaffold".into(),
            )],
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct OwaspState {
    pub red_found: BTreeSet<String>,
    pub sqli_patched: bool,
    pub xss_patched: bool,
    pub idor_patched: bool,
}

impl OwaspState {
    pub fn all_patched(&self) -> bool {
        self.sqli_patched && self.xss_patched && self.idor_patched
    }
}

#[derive(Debug, Clone)]
pub struct OpsState {
    pub miner_pid_alive: bool,
    pub docker_hardened: bool,
    pub local_runner_checked: bool,
    pub prod_checks: BTreeSet<String>,
}

impl Default for OpsState {
    fn default() -> Self {
        Self {
            miner_pid_alive: true,
            docker_hardened: false,
            local_runner_checked: false,
            prod_checks: BTreeSet::new(),
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct LabSubsystems {
    pub git: GitState,
    pub owasp: OwaspState,
    pub ops: OpsState,
}

/// Standard FIPS 180-4 SHA-256 in pure safe Rust (zero extra crates).
pub fn sha256_hex(input: &[u8]) -> String {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
        0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
        0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
        0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
        0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
        0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
        0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
        0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
        0xc67178f2,
    ];

    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
        0x5be0cd19,
    ];

    let bit_len = (input.len() as u64) * 8;
    let mut msg = input.to_vec();
    msg.push(0x80);
    while (msg.len() % 64) != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks_exact(64) {
        let mut w = [0u32; 64];
        for (slot, b) in w[..16].iter_mut().zip(chunk.chunks_exact(4)) {
            *slot = u32::from_be_bytes([b[0], b[1], b[2], b[3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for (&k, &wi) in K.iter().zip(w.iter()) {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let t1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(k)
                .wrapping_add(wi);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }

        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    let mut hex = String::with_capacity(64);
    for word in h {
        hex.push_str(&format!("{word:08x}"));
    }
    hex
}

pub fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::new();
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((triple >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3f) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((triple >> 6) & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(triple & 0x3f) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

pub fn base64_decode(encoded: &str) -> Result<String, String> {
    fn val(b: u8) -> Option<u32> {
        match b {
            b'A'..=b'Z' => Some((b - b'A') as u32),
            b'a'..=b'z' => Some((b - b'a' + 26) as u32),
            b'0'..=b'9' => Some((b - b'0' + 52) as u32),
            b'+' => Some(62),
            b'/' => Some(63),
            _ => None,
        }
    }
    let clean: Vec<u8> = encoded
        .bytes()
        .filter(|b| !b.is_ascii_whitespace())
        .collect();
    if clean.len() % 4 != 0 {
        return Err("Base64 tidak valid (panjang harus kelipatan 4).".into());
    }
    let mut bytes = Vec::new();
    for chunk in clean.chunks_exact(4) {
        let c0 = val(chunk[0]).ok_or_else(|| "Karakter Base64 tidak valid.".to_string())?;
        let c1 = val(chunk[1]).ok_or_else(|| "Karakter Base64 tidak valid.".to_string())?;
        let c2 = if chunk[2] == b'=' {
            0
        } else {
            val(chunk[2]).ok_or_else(|| "Karakter Base64 tidak valid.".to_string())?
        };
        let c3 = if chunk[3] == b'=' {
            0
        } else {
            val(chunk[3]).ok_or_else(|| "Karakter Base64 tidak valid.".to_string())?
        };
        let triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
        bytes.push(((triple >> 16) & 0xff) as u8);
        if chunk[2] != b'=' {
            bytes.push(((triple >> 8) & 0xff) as u8);
        }
        if chunk[3] != b'=' {
            bytes.push((triple & 0xff) as u8);
        }
    }
    String::from_utf8(bytes).map_err(|_| "Hasil decode bukan teks UTF-8.".to_string())
}

pub fn handle_git(git: &mut GitState, args: &[&str]) -> String {
    let sub = args.first().copied().unwrap_or("");
    match sub {
        "init" => {
            git.initialized = true;
            "Initialized empty Git repository in /home/student/project/.git/".into()
        }
        "status" => {
            let staged = if git.staged.is_empty() {
                "  (belum ada file di-stage; coba `git add .`)".to_string()
            } else {
                git.staged
                    .iter()
                    .map(|f| format!("  modified:   {f}"))
                    .collect::<Vec<_>>()
                    .join("\n")
            };
            format!(
                "On branch {}\nChanges to be committed:\n{staged}\n\
                 Hint: buat branch baru (`git checkout -b feat/modul7`), `git add .`, lalu `git commit -m \"feat: ci\"`.",
                git.branch
            )
        }
        "branch" => {
            if let Some(name) = args.get(1) {
                if !git.branches.iter().any(|b| b == name) {
                    git.branches.push((*name).to_string());
                }
                format!("Branch '{name}' dibuat. Pindah dengan `git checkout {name}`.")
            } else {
                git.branches
                    .iter()
                    .map(|b| {
                        if b == &git.branch {
                            format!("* {b}")
                        } else {
                            format!("  {b}")
                        }
                    })
                    .collect::<Vec<_>>()
                    .join("\n")
            }
        }
        "checkout" => {
            if args.get(1) == Some(&"-b") {
                if let Some(name) = args.get(2) {
                    if !git.branches.iter().any(|b| b == name) {
                        git.branches.push((*name).to_string());
                    }
                    git.branch = (*name).to_string();
                    format!("Switched to a new branch '{name}'")
                } else {
                    "Penggunaan: git checkout -b <nama-branch>".into()
                }
            } else if let Some(name) = args.get(1) {
                if git.branches.iter().any(|b| b == name) {
                    git.branch = (*name).to_string();
                    format!("Switched to branch '{name}'")
                } else {
                    format!("error: branch '{name}' tidak ditemukan. Gunakan `git checkout -b {name}`.")
                }
            } else {
                "Penggunaan: git checkout -b <nama-branch>".into()
            }
        }
        "add" => {
            let target = args.get(1).copied().unwrap_or(".");
            if !git.staged.iter().any(|f| f == target) {
                git.staged.push(target.to_string());
            }
            format!("File '{target}' masuk staging area. Lanjut dengan `git commit -m \"pesan\"`.")
        }
        "commit" => {
            if git.staged.is_empty() {
                return "Tidak ada file di staging! Jalankan `git add .` terlebih dahulu.".into();
            }
            let msg = args
                .iter()
                .position(|a| *a == "-m")
                .and_then(|i| args.get(i + 1..))
                .map(|slice| slice.join(" ").trim_matches('"').to_string())
                .unwrap_or_else(|| "feat: update".into());
            let hash = &sha256_hex(msg.as_bytes())[..7];
            git.commits.push((hash.to_string(), msg.clone()));
            git.staged.clear();
            let mut out = format!("[{} {hash}] {msg}\n 1 file changed, CI workflow triggered.", git.branch);
            if git.branch != "main" {
                out.push_str(
                    "\n\n[CI GITHUB ACTIONS PASS] Alur Branch + Commit + PR rapi!\n\
                     Flag Modul 7 -> FLAG{GIT_BRANCH_CI_PRO}",
                );
            } else {
                out.push_str(
                    "\nTips: Di proyek profesional, hindari commit langsung ke `main`. \
                     Coba `git checkout -b feat/lab` lalu commit lagi untuk membuka Flag Modul 7!",
                );
            }
            out
        }
        "log" => git
            .commits
            .iter()
            .rev()
            .map(|(h, m)| format!("commit {h} ({}) — {m}", git.branch))
            .collect::<Vec<_>>()
            .join("\n"),
        _ => "Perintah Git: git init | git status | git branch | git checkout -b <nama> | git add . | git commit -m \"pesan\" | git log".into(),
    }
}

pub fn handle_sql(query: &str) -> String {
    let q = query.trim();
    let lower = q.to_lowercase();
    if lower.is_empty() || lower == "help" {
        return "Konsol SQLite/PostgreSQL Lab (Modul 15):\n  \
                sql SHOW TABLES\n  \
                sql SELECT * FROM users\n  \
                sql SELECT * FROM progress\n  \
                sql EXPLAIN PREPARED"
            .into();
    }
    if lower.contains("show tables") {
        return "TABEL DATABASE SIBERPRESS:\n  \
                1. users      (id, username, password_argon2, role)\n  \
                2. progress   (user_id, module_id, xp, dynamic_flag_hash)\n  \
                3. audit_logs (id, ip, event, created_at)"
            .into();
    }
    if lower.contains("from users") {
        return "id | username | password_argon2                        | role\n\
                ---+----------+----------------------------------------+--------\n\
                1  | student  | $argon2id$v=19$m=19456,t=2$salt$9f8e.. | learner\n\
                2  | mentor   | $argon2id$v=19$m=19456,t=2$salt$3a1b.. | admin\n\
                Catatan: Password TIDAK pernah disimpan plaintext — selalu di-hash Argon2id!"
            .into();
    }
    if lower.contains("from progress") {
        return "user_id | module_id | xp  | dynamic_flag_hash\n\
                --------+-----------+-----+----------------------------------\n\
                1       | modul-15  | 150 | sha256(user_id + secret_salt)\n\
                Konsep Dynamic Flag: setiap user punya flag berbeda agar anti-contek!"
            .into();
    }
    if lower.contains("explain prepared") || lower.contains("prepared") {
        return "=== SQLX PREPARED STATEMENT & AXUM BACKEND ===\n\
                Query aman : sqlx::query!(\"SELECT * FROM users WHERE id = $1\", user_id)\n\
                Mengapa aman? Data parameter dikirim TERPISAH dari perintah SQL sehingga\n\
                input `' OR 1=1 --` hanya dibaca sebagai teks biasa, bukan kode SQL!\n\
                Auth       : Argon2id + Rate Limiting 60 req/menit per IP.\n\
                Flag Modul 15 -> FLAG{AXUM_SQLX_ARGON2_BACKEND}"
            .into();
    }
    format!(
        "Query '{q}' diterima oleh sandbox SQL. Coba `sql SHOW TABLES`, `sql SELECT * FROM users`, atau `sql EXPLAIN PREPARED`."
    )
}

pub fn handle_cargo(args: &[&str]) -> String {
    match args.first().copied().unwrap_or("") {
        "test" => "   Compiling siberpress-demo v0.1.0 (/home/student/project)\n\
                   running 3 tests\n\
                   test tests::cek_struct_dan_enum ... ok\n\
                   test tests::cek_match_control_flow ... ok\n\
                   test tests::cek_vec_dan_hashmap ... ok\n\
                   test result: ok. 3 passed; 0 failed; 0.00s\n\n\
                   Flag Modul 12 -> FLAG{RUST_CARGO_BASICS_PASS}"
            .into(),
        "check" => {
            if args.contains(&"--fix-borrow") {
                "    Checking siberpress-demo v0.1.0\n\
                 [OK] Borrow checker lulus: `&pesan` dipinjam tanpa memindahkan Ownership.\n\
                 [OK] Async Tokio runtime (`#[tokio::main]`) + `tracing::info!` terverifikasi.\n\
                 Finished `dev` profile in 0.42s — 0 errors, 0 warnings.\n\n\
                 Flag Modul 13 -> FLAG{RUST_OWNERSHIP_TOKIO_MASTER}"
                    .into()
            } else {
                "error[E0382]: borrow of moved value: `pesan`\n  \
                 --> src/main.rs:4:15\n  \
                 |  let pesan = String::from(\"Halo Rust\");\n  \
                 |  ambil(pesan);        // Ownership pindah ke fungsi ambil()\n  \
                 |  println!(\"{pesan}\"); // ERROR! Nilai sudah pindah!\n\n\
                 Analogi: Buku sudah kamu kasih ke teman, jadi tidak bisa dibaca lagi kecuali dipinjamkan (`&pesan`).\n\
                 Coba perbaiki dengan: `cargo check --fix-borrow`"
                    .into()
            }
        }
        "clippy" => "    Checking siberpress-demo v0.1.0\n\
                     Finished `dev` profile: 0 Clippy warnings, unsafe_code = \"forbid\"!"
            .into(),
        _ => {
            "Perintah Cargo Lab: cargo test | cargo check | cargo check --fix-borrow | cargo clippy"
                .into()
        }
    }
}

pub fn handle_wasm_pack(args: &[&str]) -> String {
    if args.first().copied() == Some("build") {
        "[INFO]: Checking for the Wasm target `wasm32-unknown-unknown`...\n\
         [INFO]: Compiling `siberpress-wasm` to WebAssembly (--release, opt-level = \"s\")\n\
         [INFO]: Running wasm-bindgen -> web/src/wasm-pkg/siberpress_wasm_bg.wasm (~110 kB gzip)\n\
         [OK] Sandbox Browser Verified: 0 raw socket, biaya server Rp 0, 0 limit jam!\n\n\
         Flag Modul 14 -> FLAG{RUST_WASM_ZERO_SERVER_COST}"
            .into()
    } else {
        "Penggunaan: wasm-pack build --target web".into()
    }
}

pub fn handle_owasp(
    owasp: &mut OwaspState,
    cmd: &str,
    args: &[&str],
    packets: &mut Vec<PacketEvent>,
) -> String {
    match cmd {
        "sqli-test" => {
            if owasp.sqli_patched {
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "firewall".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Blocked,
                    label: "SQLi BLOCKED".into(),
                    detail: "sqlx prepared statement menahan payload ' OR 1=1 --.".into(),
                });
                "[AMAN / PATCHED] Payload `' OR 1=1 --` gagal! Prepared statement `sqlx` menolaknya.".into()
            } else {
                owasp.red_found.insert("sqli".into());
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Logged,
                    label: "SQLi VULN".into(),
                    detail: "Query string concatenation bocor di /api/login (Modul 17).".into(),
                });
                let mut out = "[RED TEAM TEMUAN #1: SQL INJECTION]\n\
                               Payload : admin' OR '1'='1' --\n\
                               Dampak  : Login terlewati tanpa password karena string SQL digabung langsung!\n\
                               Tambal  : Jalankan `patch sqli` (ganti ke sqlx prepared statement)."
                    .to_string();
                maybe_award_owasp_red(owasp, &mut out);
                out
            }
        }
        "xss-test" => {
            if owasp.xss_patched {
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "firewall".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Blocked,
                    label: "XSS ESCAPED".into(),
                    detail: "HTML escaping + CSP menolak <script> tag.".into(),
                });
                "[AMAN / PATCHED] Tag `<script>` telah di-escape menjadi `&lt;script&gt;` + CSP aktif.".into()
            } else {
                owasp.red_found.insert("xss".into());
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Logged,
                    label: "XSS VULN".into(),
                    detail: "Reflected XSS di parameter bio tanpa HTML escaping.".into(),
                });
                let mut out = "[RED TEAM TEMUAN #2: CROSS-SITE SCRIPTING (XSS)]\n\
                               Payload : <script>alert('XSS')</script>\n\
                               Dampak  : Browser mengeksekusi JavaScript berbahaya dari input pengguna!\n\
                               Tambal  : Jalankan `patch xss` (HTML escape + HttpOnly Cookie + CSP)."
                    .to_string();
                maybe_award_owasp_red(owasp, &mut out);
                out
            }
        }
        "idor-test" => {
            if owasp.idor_patched {
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "firewall".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Blocked,
                    label: "403 IDOR FIX".into(),
                    detail: "Ownership check menolak akses invoice milik user lain.".into(),
                });
                "[AMAN / PATCHED] HTTP 403 Forbidden — server memverifikasi `invoice.owner_id == session.user_id`.".into()
            } else {
                owasp.red_found.insert("idor".into());
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: Protocol::Tcp,
                    port: 3000,
                    status: PacketStatus::Logged,
                    label: "IDOR VULN".into(),
                    detail: "GET /api/invoice/102 membocorkan data milik user lain.".into(),
                });
                let mut out = "[RED TEAM TEMUAN #3: IDOR (BROKEN ACCESS CONTROL)]\n\
                               Request : GET /api/invoice/102 (milik user_id=2)\n\
                               Dampak  : Cukup ubah angka ID di URL, data orang lain langsung terbaca!\n\
                               Tambal  : Jalankan `patch idor` (cek kepemilikan di backend Axum)."
                    .to_string();
                maybe_award_owasp_red(owasp, &mut out);
                out
            }
        }
        "patch" => {
            let target = args.first().copied().unwrap_or("");
            match target {
                "sqli" => owasp.sqli_patched = true,
                "xss" => owasp.xss_patched = true,
                "idor" => owasp.idor_patched = true,
                "all" => {
                    owasp.sqli_patched = true;
                    owasp.xss_patched = true;
                    owasp.idor_patched = true;
                }
                _ => return "Penggunaan: patch sqli | patch xss | patch idor".into(),
            }
            let mut out = format!(
                "[BLUE TEAM PATCH] Celah '{target}' berhasil ditambal di backend Axum!\n\
                 Status Patch -> SQLi: {} | XSS: {} | IDOR: {}",
                yes_no(owasp.sqli_patched),
                yes_no(owasp.xss_patched),
                yes_no(owasp.idor_patched)
            );
            if owasp.all_patched() {
                out.push_str(
                    "\n\n[BLUE TEAM SEMPURNA] Seluruh celah OWASP Top 10 di lab tertutup!\n\
                     Flag Blue Team Modul 17 -> FLAG{OWASP_BLUE_TEAM_PATCHED}",
                );
            }
            out
        }
        _ => "Gunakan: sqli-test | xss-test | idor-test | patch sqli|xss|idor".into(),
    }
}

fn maybe_award_owasp_red(owasp: &OwaspState, out: &mut String) {
    if owasp.red_found.len() >= 2 {
        out.push_str(
            "\n\n[RED TEAM AUDIT LENGKAP] Kamu menemukan celah OWASP Top 10 di lab legal!\n\
             Flag Red Team Modul 17 -> FLAG{OWASP_RED_TEAM_AUDIT}",
        );
    } else {
        out.push_str(
            "\n(Temukan minimal 2 celah dengan `sqli-test`, `xss-test`, atau `idor-test` untuk membuka Flag Red Team!)",
        );
    }
}

fn yes_no(b: bool) -> &'static str {
    if b { "AMAN" } else { "RENTAN" }
}

pub fn handle_crypto(cmd: &str, args: &[&str]) -> String {
    match cmd {
        "hash" => {
            let algo = args.first().copied().unwrap_or("sha256");
            let text = if args.len() > 1 {
                args[1..].join(" ")
            } else {
                "siberpress".to_string()
            };
            match algo {
                "sha256" => {
                    let digest = sha256_hex(text.as_bytes());
                    format!(
                        "SHA-256(\"{text}\") =\n{digest}\n\n\
                         Catatan: Hashing bersifat SATU ARAH (seperti blender buah — tidak bisa dibalik jadi buah utuh).\n\
                         Flag Modul 16 -> FLAG{{KRIPTO_SHA256_RECON_LEGAL}}"
                    )
                }
                "argon2" => {
                    let digest = sha256_hex(format!("argon2id$salt${text}").as_bytes());
                    format!(
                        "Argon2id (Simulasi Memory-Hard Hash untuk Password):\n\
                         $argon2id$v=19$m=19456,t=2,p=1$siberpress${}\n\
                         Kenapa Argon2 untuk password? Sengaja lambat & butuh RAM agar tahan brute-force GPU!",
                        &digest[..32]
                    )
                }
                _ => "Penggunaan: hash sha256 <teks> | hash argon2 <password>".into(),
            }
        }
        "base64" => {
            let mode = args.first().copied().unwrap_or("");
            let payload = if args.len() > 1 {
                args[1..].join(" ")
            } else {
                String::new()
            };
            match mode {
                "encode" if !payload.is_empty() => format!(
                    "Base64 Encode: {}\n(Ingat: Base64 BUKAN enkripsi, hanya pengkodean teks!)",
                    base64_encode(payload.as_bytes())
                ),
                "decode" if !payload.is_empty() => match base64_decode(&payload) {
                    Ok(decoded) => format!("Base64 Decode: {decoded}"),
                    Err(e) => e,
                },
                _ => "Penggunaan: base64 encode <teks> | base64 decode <base64>".into(),
            }
        }
        _ => {
            "Gunakan: hash sha256 <teks> | hash argon2 <pass> | base64 encode/decode <teks>".into()
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sha256_matches_standard_vector_and_base64_roundtrips() {
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
        let enc = base64_encode(b"SiberPress Rust WASM");
        assert_eq!(base64_decode(&enc).unwrap(), "SiberPress Rust WASM");
    }
}
