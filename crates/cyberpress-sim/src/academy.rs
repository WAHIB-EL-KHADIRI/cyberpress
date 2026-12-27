//! CyberPress v3.0 Learn Hub data: 4-Track Career Roadmap Tree, Career Quiz,
//! Multi-Machine Networks, Recent Threats (CVE labs), and Mini-App CyberScan/CyberDetect/CVE.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoadmapNode {
    pub id: String,
    pub track: String,
    pub track_color: String,
    pub level_label: String,
    pub title: String,
    pub subtitle: String,
    pub cert_badge: Option<String>,
    pub est_hours: String,
    pub outcomes: Vec<String>,
    pub sections: Vec<String>,
    pub linked_module_id: String,
    pub linked_practice: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkLabCard {
    pub id: String,
    pub title: String,
    pub difficulty: String,
    pub machines: u8,
    pub duration_min: u16,
    pub summary: String,
    pub tags: Vec<String>,
    pub target_ip: String,
    pub custom_flag: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecentThreatCard {
    pub id: String,
    pub cve_id: String,
    pub title: String,
    pub severity: String,
    pub age_label: String,
    pub summary: String,
    pub mitigation: String,
    pub terminal_cmd: String,
    pub expected_flag: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanHostRecord {
    pub ip: String,
    pub hostname: String,
    pub country: String,
    pub org: String,
    pub port: u16,
    pub service: String,
    pub banner: String,
    pub note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectSample {
    pub filename: String,
    pub sha256: String,
    pub malicious_count: u8,
    pub total_engines: u8,
    pub verdict: String,
    pub behavior: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CveRecord {
    pub cve_id: String,
    pub cvss: String,
    pub product: String,
    pub summary: String,
    pub fix: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LearnHubSnapshot {
    pub roadmap: Vec<RoadmapNode>,
    pub networks: Vec<NetworkLabCard>,
    pub recent_threats: Vec<RecentThreatCard>,
    pub scan_hosts: Vec<ScanHostRecord>,
    pub detect_samples: Vec<DetectSample>,
    pub cve_records: Vec<CveRecord>,
}

pub fn build_learn_hub() -> LearnHubSnapshot {
    LearnHubSnapshot {
        roadmap: default_roadmap(),
        networks: default_networks(),
        recent_threats: default_recent_threats(),
        scan_hosts: default_scan_hosts(),
        detect_samples: default_detect_samples(),
        cve_records: default_cve_records(),
    }
}

fn default_roadmap() -> Vec<RoadmapNode> {
    vec![
        RoadmapNode {
            id: "rm-presec".into(),
            track: "foundation".into(),
            track_color: "#0d5921".into(),
            level_label: "Fondasi 1 · Pemula Nol".into(),
            title: "Fondasi Komputer, Hardware 3D & Jaringan".into(),
            subtitle: "Pahami CPU/RAM, DNS, Port, Firewall, HTTP/WebSockets & Chrome DevTools."
                .into(),
            cert_badge: Some("CYBER-0 · Foundations".into()),
            est_hours: "8 jam · 0 Limit".into(),
            outcomes: vec![
                "Merakit PC & perangkat jaringan di Cold Boot 3D tanpa salah komponen".into(),
                "Memahami IP, DNS, Shared IP Error 1003, Port TCP/UDP & UFW".into(),
                "Membedah Header HTTP, TLS, WebSocket & file WASM di Chrome DevTools".into(),
            ],
            sections: vec![
                "Modul 0: Cara Kerja Komputer & Memori (Stack vs Heap)".into(),
                "Modul 1: Domain, IP, DNS & Shared IP".into(),
                "Modul 2: Port, TCP vs UDP & Firewall (Red + Blue Team)".into(),
                "Modul 3: HTTP, HTTPS, Headers & WebSockets".into(),
                "Modul 4: Menguasai Chrome DevTools".into(),
            ],
            linked_module_id: "modul-0".into(),
            linked_practice: None,
        },
        RoadmapNode {
            id: "rm-cyber101".into(),
            track: "foundation".into(),
            track_color: "#004cff".into(),
            level_label: "Fondasi 2 · Inti Industri".into(),
            title: "Cyber Security 101, Linux, Git & Rust WASM".into(),
            subtitle: "Kuasai terminal Linux, Wireshark/tcpdump, Git CI, Python, & otak Rust WASM."
                .into(),
            cert_badge: Some("CYBER-1 · Core".into()),
            est_hours: "16 jam · 0 Limit".into(),
            outcomes: vec![
                "Mengoperasikan Linux CLI, pipe, grep, chmod & audit log SSH".into(),
                "Menganalisis paket TCP 3-way handshake & skrip otomasi Python".into(),
                "Memahami Rust Ownership, Cargo test, & arsitektur WebAssembly".into(),
            ],
            sections: vec![
                "Modul 5–6: Linux Shell & Analisis Paket Jaringan".into(),
                "Modul 7–8: GitHub CI & Otomatisasi Python".into(),
                "Modul 9–11: Frontend Split-View, xterm.js & Lab 3D Three.js".into(),
                "Modul 12–14: Rust Dasar, Ownership & WebAssembly".into(),
            ],
            linked_module_id: "modul-5".into(),
            linked_practice: Some("challenges".into()),
        },
        // Track A: Security Analyst (Blue)
        RoadmapNode {
            id: "rm-soc1".into(),
            track: "analyst".into(),
            track_color: "#004cff".into(),
            level_label: "Security Analyst · Level 1".into(),
            title: "SOC Level 1 — Alert Triage & Blue Team".into(),
            subtitle: "Peran tim SOC, SIEM Log Explorer, Phishing, IP Hunter, Wireshark & MITRE."
                .into(),
            cert_badge: Some("SAL-1 · Analyst L1".into()),
            est_hours: "12 jam".into(),
            outcomes: vec![
                "Melakukan triase alert True Positive vs False Positive secara presisi".into(),
                "Menggunakan IP Hunter, CyberDetect (VirusTotal), & Playbook SOC".into(),
                "Memetakan peran SOC L1/L2, CERT, GRC & memblokir IP penyerang".into(),
            ],
            sections: vec![
                "1. Meet the SOC & Hierarki Blue Team (Internal vs MSSP)".into(),
                "2. Triase Alert L1, MTTR, Playbooks & Asset Inventory".into(),
                "3. Phishing Analysis, CyberDetect & Network Traffic Analysis".into(),
                "4. Praktik Langsung: SOC Simulator & Game CISO 7 Insiden".into(),
            ],
            linked_module_id: "modul-2".into(),
            linked_practice: Some("soc".into()),
        },
        RoadmapNode {
            id: "rm-soc2".into(),
            track: "analyst".into(),
            track_color: "#004cff".into(),
            level_label: "Security Analyst · Level 2".into(),
            title: "SOC Level 2 — Detection & Threat Hunting".into(),
            subtitle: "Perburuan ancaman berbasis hipotesis, IOC, Timeline Attack Chain & IR."
                .into(),
            cert_badge: Some("SAL-2 · Hunter".into()),
            est_hours: "10 jam".into(),
            outcomes: vec![
                "Merumuskan hipotesis perburuan dari intelijen TLP:AMBER".into(),
                "Menyusun Attack Chain 3 Tahap & memetakan taktik MITRE ATT&CK".into(),
                "Menghasilkan Threat Report & memvalidasi temuan secara objektif".into(),
            ],
            sections: vec![
                "1. Threat Intel (CTI), Host & Network IOCs".into(),
                "2. Detection Engineering & SIEM Hunting Queries".into(),
                "3. Praktik Langsung: Threat Hunting Simulator".into(),
            ],
            linked_module_id: "modul-16".into(),
            linked_practice: Some("hunting".into()),
        },
        RoadmapNode {
            id: "rm-win-ir".into(),
            track: "analyst".into(),
            track_color: "#004cff".into(),
            level_label: "Security Analyst · Spesialis".into(),
            title: "Endpoint, Forensik Disk & Windows IR".into(),
            subtitle: "Write-Blocker, SHA-256 Imaging, Persistence, Lateral Movement & Timeline."
                .into(),
            cert_badge: None,
            est_hours: "10 jam".into(),
            outcomes: vec![
                "Merakit stasiun forensik anti-tamper dengan Hardware Write-Blocker".into(),
                "Mendeteksi proses liar, persistence cron/registry & kebocoran data".into(),
                "Memimpin krisis insiden ransomware lewat Tabletop Exercises".into(),
            ],
            sections: vec![
                "1. Lab 3D Forensik Disk & Verifikasi Hash SHA-256".into(),
                "2. Linux/Windows Endpoint, Persistence & Memory Triage".into(),
                "3. Praktik Langsung: Tabletop Crisis Response".into(),
            ],
            linked_module_id: "modul-18".into(),
            linked_practice: Some("tabletop".into()),
        },
        // Track B: Penetration Tester (Red)
        RoadmapNode {
            id: "rm-jrpt".into(),
            track: "pentester".into(),
            track_color: "#dd2c1e".into(),
            level_label: "Penetration Tester · Level 1".into(),
            title: "Jr Penetration Tester & Search Skills".into(),
            subtitle: "Recon legal, Nmap/Scan, CyberScan (Shodan), CVE DB, OWASP & PrivEsc.".into(),
            cert_badge: Some("PT-1 · Jr Pentester".into()),
            est_hours: "14 jam".into(),
            outcomes: vec![
                "Menguasai OSINT legal via CyberScan, CyberDetect, & Database CVE".into(),
                "Memindai layanan port, menguji celah web & menulis skrip Python".into(),
                "Menyelesaikan tantangan CTF mandiri tanpa panduan langkah".into(),
            ],
            sections: vec![
                "1. Search Skills: CyberScan (Shodan), CyberDetect & CVE Lookup".into(),
                "2. Network Reconnaissance, Nmap & Analisis Layanan".into(),
                "3. Praktik Langsung: Arena CTF Challenges (Red Team)".into(),
            ],
            linked_module_id: "modul-6".into(),
            linked_practice: Some("challenges".into()),
        },
        RoadmapNode {
            id: "rm-webapp".into(),
            track: "pentester".into(),
            track_color: "#dd2c1e".into(),
            level_label: "Penetration Tester · Web".into(),
            title: "Web App Pentesting & Red Teaming".into(),
            subtitle: "SQL Injection, XSS, IDOR, Auth Bypass, WAF, Pivoting & Attacking LLMs."
                .into(),
            cert_badge: Some("WEB-1 · AppSec".into()),
            est_hours: "12 jam".into(),
            outcomes: vec![
                "Membuktikan celah OWASP Top 10 di lab legal lalu menambalnya di Rust Axum".into(),
                "Menjelajahi jaringan multi-mesin DMZ -> VLAN internal (Networks)".into(),
                "Menguji keamanan LLM/AI Agent dari Prompt Injection".into(),
            ],
            sections: vec![
                "1. Modul 17: OWASP Top 10 (SQLi, XSS, IDOR) Red + Blue Team".into(),
                "2. Multi-Machine Networks Pivoting & Recent CVE Threats".into(),
                "3. Attacking & Defending AI Agents".into(),
            ],
            linked_module_id: "modul-17".into(),
            linked_practice: Some("challenges".into()),
        },
        // Track C: Security Engineer (Orange)
        RoadmapNode {
            id: "rm-seceng".into(),
            track: "engineer".into(),
            track_color: "#ff5206".into(),
            level_label: "Security Engineer · Inti".into(),
            title: "Security Engineering & Secure by Design".into(),
            subtitle: "Arsitektur aman Rust/Axum, Argon2id, Trade-off Bisnis vs Keamanan & Policy."
                .into(),
            cert_badge: Some("ENG-1 · Builder".into()),
            est_hours: "12 jam".into(),
            outcomes: vec![
                "Menyeimbangkan kebutuhan bisnis dengan kontrol keamanan nyata".into(),
                "Mendesain database SQL (`sqlx`), Argon2id & Rate Limiting anti-abuse".into(),
                "Menerapkan prinsip Secure by Design & zero unsafe Rust".into(),
            ],
            sections: vec![
                "1. Modul 15: Database SQL, sqlx Prepared Statements & Argon2id".into(),
                "2. Tabletop: Trade-off Bisnis vs Keamanan untuk Startup".into(),
                "3. Lab 3D Server Rack 4U Data Center".into(),
            ],
            linked_module_id: "modul-15".into(),
            linked_practice: Some("tabletop".into()),
        },
        RoadmapNode {
            id: "rm-devsecops".into(),
            track: "engineer".into(),
            track_color: "#ff5206".into(),
            level_label: "Security Engineer · DevSecOps".into(),
            title: "DevSecOps, Container & Cloud Defense".into(),
            subtitle:
                "CI/CD Security, Docker `--cap-drop ALL`, Egress Firewall & Firecracker MicroVM."
                    .into(),
            cert_badge: None,
            est_hours: "10 jam".into(),
            outcomes: vec![
                "Mengamankan pipeline GitHub Actions, Docker, & Egress anti-mining".into(),
                "Membangun Custom Lab Builder & Local Lab Runner CLI Rust".into(),
                "Merilis platform produksi dengan HTTPS Cloudflare/Caddy & Backup".into(),
            ],
            sections: vec![
                "1. Modul 18: Hardened Docker, Egress Firewall & Firecracker".into(),
                "2. Modul 19–20: Custom Lab Builder, Local Runner & Rilis v1.0".into(),
            ],
            linked_module_id: "modul-19".into(),
            linked_practice: Some("tabletop".into()),
        },
        // Track D: AI & Agentic AI Security (Purple)
        RoadmapNode {
            id: "rm-aisec".into(),
            track: "ai".into(),
            track_color: "#7c3aed".into(),
            level_label: "AI Track · Level 1".into(),
            title: "AI Security Fundamentals & Prompt Defense".into(),
            subtitle: "Cara kerja LLM, Prompt Injection, Data Poisoning & AI Supply Chain.".into(),
            cert_badge: Some("AI-1 · AI Security".into()),
            est_hours: "8 jam".into(),
            outcomes: vec![
                "Memahami arsitektur dasar AI, token, & permukaan serangan LLM".into(),
                "Menguji & menahan Prompt Injection secara legal di Sandbox".into(),
                "Menerapkan threat modeling (STRIDE/OWASP LLM) pada aplikasi AI".into(),
            ],
            sections: vec![
                "1. Fondasi AI, Model, & Risiko Data Poisoning".into(),
                "2. Prompt Security: Direct & Indirect Prompt Injection".into(),
                "3. Praktik Langsung: AI Agent + Inspector Trace Sandbox".into(),
            ],
            linked_module_id: "modul-20".into(),
            linked_practice: Some("ai-sandbox".into()),
        },
        RoadmapNode {
            id: "rm-agentic".into(),
            track: "ai".into(),
            track_color: "#7c3aed".into(),
            level_label: "AI Track · Lanjutan".into(),
            title: "Agentic AI Security & Inspector Trace".into(),
            subtitle: "Agent Hijacking, Otoritas Tool/MCP, Memori Agent & Mencegah Rogue Agent."
                .into(),
            cert_badge: None,
            est_hours: "8 jam".into(),
            outcomes: vec![
                "Mengaudit delegasi sub-agent & panggilan tool lewat Inspector Trace".into(),
                "Mendeteksi & memblokir pembajakan tool (Agent Hijacking / Rogue Actions)".into(),
                "Menerapkan prinsip Least Privilege untuk MCP & Tool Calling".into(),
            ],
            sections: vec![
                "1. Arsitektur Orchestrator -> Sub-Agent -> Tool Calls".into(),
                "2. Inspeksi Trace JSON & Pengujian Guardrail Otoritas".into(),
                "3. Praktik Langsung: OrbitCyber Cargo Agent Inspector".into(),
            ],
            linked_module_id: "modul-20".into(),
            linked_practice: Some("ai-sandbox".into()),
        },
    ]
}

fn default_networks() -> Vec<NetworkLabCard> {
    vec![
        NetworkLabCard {
            id: "net-dmz-pivot".into(),
            title: "Operasi DMZ -> Internal VLAN Pivot".into(),
            difficulty: "Easy".into(),
            machines: 3,
            duration_min: 20,
            summary: "Pindai web gateway DMZ, temukan rute pivot ke server aplikasi internal, dan amankan database PostgreSQL.".into(),
            tags: vec!["Pivoting".into(), "DMZ".into(), "UFW".into()],
            target_ip: "10.20.0.80".into(),
            custom_flag: "FLAG{NETWORK_DMZ_PIVOT_OK}".into(),
        },
        NetworkLabCard {
            id: "net-ad-corp".into(),
            title: "Simulasi Jaringan Korporat Active Directory".into(),
            difficulty: "Medium".into(),
            machines: 4,
            duration_min: 35,
            summary: "Petakan Domain Controller (port 88/389/445), deteksi kerentanan SMB & audit lateral movement antar subnet.".into(),
            tags: vec!["Active Directory".into(), "Kerberos".into(), "Blue/Red".into()],
            target_ip: "10.30.1.10".into(),
            custom_flag: "FLAG{AD_CORP_NETWORK_MAPPED}".into(),
        },
        NetworkLabCard {
            id: "net-zero-trust".into(),
            title: "Zero-Trust MicroVM & Container Mesh".into(),
            difficulty: "Hard".into(),
            machines: 4,
            duration_min: 40,
            summary: "Uji isolasi antar layanan microservice, cek aturan egress anti-mining, dan validasi jaringan mTLS.".into(),
            tags: vec!["Zero Trust".into(), "Docker".into(), "mTLS".into()],
            target_ip: "10.40.2.5".into(),
            custom_flag: "FLAG{ZEROTRUST_MESH_VERIFIED}".into(),
        },
    ]
}

fn default_recent_threats() -> Vec<RecentThreatCard> {
    vec![
        RecentThreatCard {
            id: "rt-cve-1".into(),
            cve_id: "CVE-2025-55182".into(),
            title: "React2Shell — Remote Code Execution Server Components".into(),
            severity: "CRITICAL · 9.8".into(),
            age_label: "Lab Kilat · 15 mnt".into(),
            summary: "Analisis kerentanan deserialisasi payload pada endpoint server web modern & cara memverifikasi patch versi aman.".into(),
            mitigation: "Upgrade framework ke versi terpatch + blokir payload tidak valid di WAF/Cloudflare.".into(),
            terminal_cmd: "curl -v http://srv-app.local:3000/api/status".into(),
            expected_flag: "FLAG{RECENT_CVE_TRIAGE_DONE}".into(),
        },
        RecentThreatCard {
            id: "rt-cve-2".into(),
            cve_id: "CVE-2026-123158".into(),
            title: "OpenSSH Brute-Force & Auth Bypass Hardening".into(),
            severity: "HIGH · 8.1".into(),
            age_label: "Lab Kilat · 15 mnt".into(),
            summary: "Inspeksi pola serangan autentikasi SSH di `/var/log/auth.log`, pindah port ke 2220 & aktifkan kunci publik.".into(),
            mitigation: "Nonaktifkan PasswordAuthentication, batasi port 22 via UFW, aktifkan Fail2Ban/Rate Limit.".into(),
            terminal_cmd: "python3 scripts/audit.py".into(),
            expected_flag: "FLAG{PYTHON_LOG_AUTOMATION}".into(),
        },
        RecentThreatCard {
            id: "rt-cve-3".into(),
            cve_id: "ASI01-2026".into(),
            title: "The Agent Took a Shortcut — Hijack Tool AI Agent".into(),
            severity: "HIGH · AI".into(),
            age_label: "Lab Kilat · 15 mnt".into(),
            summary: "Studi kasus nyata di mana instruksi berbahaya di data logistik membajak AI Agent untuk mengeksekusi tool sensitif.".into(),
            mitigation: "Terapkan pemisahan data vs instruksi, allowlist tool, & audit trace via Inspector!".into(),
            terminal_cmd: "recon srv-app.local".into(),
            expected_flag: "FLAG{AGENTIC_AI_INSPECTOR_PRO}".into(),
        },
    ]
}

fn default_scan_hosts() -> Vec<ScanHostRecord> {
    vec![
        ScanHostRecord {
            ip: "10.10.2.50".into(),
            hostname: "srv-app.local".into(),
            country: "ID".into(),
            org: "CyberPress Academy".into(),
            port: 2220,
            service: "OpenSSH 9.6 (Alt Port)".into(),
            banner: "SSH-2.0-CyberPress_Lab".into(),
            note: "Host latihan legal resmi CyberPress.".into(),
        },
        ScanHostRecord {
            ip: "185.220.101.44".into(),
            hostname: "c2-shadow.bad-actor.test".into(),
            country: "XX".into(),
            org: "Bulletproof-Sim Hosting".into(),
            port: 4444,
            service: "Suspicious Beacon Listener".into(),
            banner: "SIM-C2-BEACON-v4 (MALICIOUS)".into(),
            note: "TERDETEKSI BERBAHAYA (Threat Intel Score: 96/100) — Wajib blokir di Firewall!".into(),
        },
        ScanHostRecord {
            ip: "203.0.113.42".into(),
            hostname: "scanner-bot.test".into(),
            country: "ZZ".into(),
            org: "Botnet-Sim Relay".into(),
            port: 22,
            service: "SSH Brute-Force Origin".into(),
            banner: "Auto-SSH-Sprayer-Sim".into(),
            note: "Sumber 48 percobaan brute-force SSH di `/var/log/auth.log` — Flag OSINT: FLAG{SEARCH_SKILLS_OSINT_PRO}".into(),
        },
        ScanHostRecord {
            ip: "104.21.40.10".into(),
            hostname: "lab.cyberpress.dev".into(),
            country: "ID".into(),
            org: "Cloudflare Edge Proxy".into(),
            port: 443,
            service: "HTTPS TLS 1.3".into(),
            banner: "Server: cloudflare (Shared IP — butuh Host Header)".into(),
            note: "Akses langsung lewat IP memicu Error 1003.".into(),
        },
    ]
}

fn default_detect_samples() -> Vec<DetectSample> {
    vec![
        DetectSample {
            filename: "invoice_payment.exe".into(),
            sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855".into(),
            malicious_count: 42,
            total_engines: 68,
            verdict: "MALICIOUS (Trojan.PhishDropper.Sim)".into(),
            behavior: "Mencoba menghubungi 185.220.101.44:4444 dan menambahkan persistence cron! Flag: FLAG{SEARCH_SKILLS_OSINT_PRO}".into(),
        },
        DetectSample {
            filename: "cyberpress_wasm_bg.wasm".into(),
            sha256: "9b74c9897bac770ffc029102a200c5de5e9870210f9d4c22e31b2c7e1a54f110".into(),
            malicious_count: 0,
            total_engines: 68,
            verdict: "CLEAN (0/68 Deteksi)".into(),
            behavior: "Biner WebAssembly murni yang terisolasi di sandbox browser.".into(),
        },
        DetectSample {
            filename: "nightly_backup.sh".into(),
            sha256: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a".into(),
            malicious_count: 0,
            total_engines: 68,
            verdict: "CLEAN (Skrip Resmi Internal)".into(),
            behavior: "Menyalin backup DB terenkripsi ke NAS internal 10.10.2.90 jam 02:00.".into(),
        },
    ]
}

fn default_cve_records() -> Vec<CveRecord> {
    vec![
        CveRecord {
            cve_id: "CVE-2025-55182".into(),
            cvss: "9.8 CRITICAL".into(),
            product: "React Server Components (Simulasi Edukasi)".into(),
            summary: "Celah deserialisasi pada endpoint server rendering memungkinkan eksekusi kode jarak jauh jika belum dipatch.".into(),
            fix: "Update ke rilis patch resmi & validasi payload ketat di lapisan API.".into(),
        },
        CveRecord {
            cve_id: "CVE-2026-123158".into(),
            cvss: "8.1 HIGH".into(),
            product: "OpenSSH Server Config".into(),
            summary: "Konfigurasi SSH usang dengan login password terbuka rentan terhadap serangan brute-force otomatis.".into(),
            fix: "Wajib pakai SSH Key, tutup port 22 untuk publik, aktifkan rate limiting.".into(),
        },
        CveRecord {
            cve_id: "CVE-2026-1337".into(),
            cvss: "7.5 HIGH".into(),
            product: "CyberPress Lab Demo PoC".into(),
            summary: "Contoh celah edukasi untuk melatih kewaspadaan sebelum menjalankan skrip PoC dari GitHub publik.".into(),
            fix: "Selalu baca seluruh kode PoC di sandbox terisolasi — jangan pernah jalankan skrip asing di laptop utama!".into(),
        },
    ]
}
