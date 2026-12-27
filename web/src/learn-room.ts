import { getLang, t } from "./i18n";
import type { GlossaryEntry, MentorResponse, SimpleFeedback, UiStateSnapshot } from "./types";
import type { ViewSiteKind } from "./view-sites";

export interface LearnRoomState {
  openTask: 1 | 2 | 3 | 4;
  mentorOpen: boolean;
  mentorReply: MentorResponse | null;
  hintLevelByModule: Record<string, number>;
  quizFeedback: Record<string, { ok: boolean; text: string }>;
  guidedFeedback: Record<string, { ok: boolean; text: string }>;
  guidedHintsOpen: Record<string, boolean>;
  whyOpenByModule: Record<string, boolean>;
  warmupAnswerByModule: Record<string, { picked: boolean; ok: boolean }>;
  flagFeedback: { ok: boolean; text: string } | null;
  copiedIpFlash: boolean;
}

export interface LearnRoomHandlers {
  onBackToDashboard: () => void;
  onSelectModule: (moduleId: string) => void;
  onToggleBookmark: (moduleId: string) => void;
  onMarkTask1Done: (moduleId: string) => void;
  onRunExperiment: (moduleId: string, cmd: string) => void;
  onAnswerQuiz: (quizId: string, optIndex: number) => void;
  onAnswerGuided: (qid: string, answer: string) => SimpleFeedback;
  onSubmitFlag: (flag: string) => void;
  onOpenEchoTutor: () => void;
  onOpenLab3D: (scenarioId?: string) => void;
  onOpenViewSite: (site: ViewSiteKind) => void;
  onOpenOsintMiniApp: () => void;
  onOpenAiSandbox: () => void;
  onOpenBuilder: () => void;
  onToggleSplitView: () => void;
  onOpenGlossaryTerm: (entry: GlossaryEntry, anchorEl: HTMLElement) => void;
  onUiRefresh: () => void;
}

interface ModulePedagogyExtra {
  warmupStatement: string;
  warmupTruth: boolean;
  warmupWhy: string;
  proTip: string;
  whyMatters: string;
  pillCommands: [string, string][];
  tableTitle: string;
  tableHeaders: [string, string, string];
  tableRows: [string, string, string][];
  primaryViewSite: { kind: ViewSiteKind; cta: string } | null;
}

function getModulePedagogy(modNum: number): ModulePedagogyExtra {
  const en = getLang() === "en";
  switch (modNum) {
    case 0:
      return {
        warmupStatement: en
          ? "Data in RAM stays saved permanently even when laptop power is completely disconnected."
          : "Data di RAM akan tetap tersimpan permanen meskipun listrik laptop diputus total.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! RAM is volatile (temporary workspace), while NVMe/SSD stores data permanently."
          : "Salah! RAM bersifat volatile (meja kerja sementara), sedangkan SSD/NVMe menyimpan data permanen.",
        proTip: en
          ? "In the 3D Cold Boot Lab, click any component on the bench to automatically zoom-inspect its physical shape!"
          : "Di Lab 3D Cold Boot v4.1, klik komponen di atas meja untuk otomatis zoom inspeksi bentuk fisiknya!",
        whyMatters: en
          ? "Understanding CPU, RAM (Stack/Heap) & Storage is the foundation for Rust Ownership, in-memory malware, and disk forensics!"
          : "Memahami CPU, RAM (Stack/Heap), & Storage adalah fondasi utama untuk mengerti Ownership di Rust, malware in-memory, dan forensik disk!",
        pillCommands: en
          ? [
              ["uname -a", "Show CPU architecture and OS kernel details"],
              ["free -h", "Inspect used vs available RAM memory"],
              ["lsblk", "List block storage devices (NVMe, HDD, partitions)"]
            ]
          : [
              ["uname -a", "Menampilkan info arsitektur CPU & kernel sistem operasi"],
              ["free -h", "Melihat kapasitas RAM terpakai vs tersisa"],
              ["lsblk", "Mendaftar perangkat penyimpanan (NVMe, HDD, partisi)"]
            ],
        tableTitle: en ? "Quick Comparison: Stack vs Heap" : "Perbandingan Cepat: Stack vs Heap",
        tableHeaders: en ? ["Aspect", "Stack", "Heap"] : ["Aspek", "Stack", "Heap"],
        tableRows: en
          ? [
              ["Speed", "Blazing fast (LIFO)", "Flexible dynamic allocation"],
              ["Data Size", "Fixed at compile time", "Dynamic (Vec, String)"],
              ["Role in Rust", "Auto-cleaned on scope exit", "Guarded by Ownership rules"]
            ]
          : [
              ["Kecepatan", "Sangat cepat (LIFO)", "Lebih fleksibel, alokasi dinamis"],
              ["Ukuran Data", "Tetap saat kompilasi", "Dinamis (Vec, String)"],
              ["Peran di Rust", "Bersih otomatis saat keluar scope", "Dijaga aturan Ownership"]
            ],
        primaryViewSite: null
      };
    case 1:
      return {
        warmupStatement: en
          ? "DNS translates human-friendly domain names into numeric IP addresses."
          : "DNS berfungsi menerjemahkan nama domain ramah manusia menjadi alamat IP angka.",
        warmupTruth: true,
        warmupWhy: en
          ? "True! Without DNS, we'd have to memorize numbers like 104.21.40.10 for every website."
          : "Benar! Tanpa DNS, kita harus menghafal angka IP seperti 104.21.40.10 setiap kali membuka web.",
        proTip: en
          ? "Watch the dark CLI Mirror inside View Site 'How DNS Works' — every GUI click shows the real `nslookup`/`dig` commands!"
          : "Perhatikan kotak hitam CLI Mirror di View Site 'Cara Kerja DNS' — setiap klik GUI langsung memperlihatkan perintah nslookup/dig aslinya!",
        whyMatters: en
          ? "Almost every SOC & Pentest investigation starts with DNS: uncovering hidden subdomains, inspecting SPF/TXT anti-phishing rules, and tracing C2 servers!"
          : "Hampir setiap investigasi SOC & Pentest dimulai dari DNS: mencari subdomain tersembunyi, memeriksa SPF/TXT anti-phishing, dan melacak server C2!",
        pillCommands: en
          ? [
              ["nslookup siberpress.lab", "Resolve domain to IP & inspect A, MX, CNAME, TXT records"],
              ["dig siberpress.lab", "Fast, concise Linux DNS lookup utility"],
              ["cat /etc/hosts", "View local static host mappings checked before public DNS"]
            ]
          : [
              ["nslookup siberpress.lab", "Menerjemahkan domain ke IP / cek record A, MX, CNAME, TXT"],
              ["dig siberpress.lab", "Query DNS cepat & ringkas favorit engineer Linux"],
              ["cat /etc/hosts", "Melihat peta domain lokal prioritas pertama sebelum DNS publik"]
            ],
        tableTitle: en ? "Comparison: Domain Name vs Direct Shared IP" : "Perbandingan: Domain Langsung vs Akses IP Shared",
        tableHeaders: en ? ["Aspect", "Via Domain Name", "Via Direct IP"] : ["Aspek", "Via Nama Domain", "Via IP Langsung"],
        tableRows: en
          ? [
              ["Host Header", "Clearly identifies target site", "Missing / ambiguous on CDN"],
              ["TLS Certificate", "Valid HTTPS Padlock", "Not Secure / Name Mismatch"],
              ["Cloudflare CDN", "Routes cleanly to origin", "Error 1003 Direct IP Access"]
            ]
          : [
              ["Host Header", "Jelas menunjuk situs tujuan", "Kosong / ambigu di CDN"],
              ["Sertifikat TLS", "Valid (Gembok HTTPS)", "Not Secure / Mismatch"],
              ["Cloudflare", "Lolos ke origin server", "Error 1003 Direct IP Access"]
            ],
        primaryViewSite: { kind: "site-dns", cta: en ? "🌐 View Site: How DNS Works" : "🌐 View Site: Cara Kerja DNS" }
      };
    case 2:
      return {
        warmupStatement: en
          ? "UDP always performs a 3-Way Handshake before sending packets so zero data is ever lost."
          : "UDP selalu melakukan 3-Way Handshake sebelum mengirim paket agar 100% bebas kehilangan data.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! TCP uses the 3-Way Handshake (SYN, SYN-ACK, ACK). UDP is fast and connectionless for DNS/streaming."
          : "Salah! TCP yang memakai 3-Way Handshake (SYN, SYN-ACK, ACK). UDP cepat tanpa jabat tangan untuk DNS/streaming.",
        proTip: en
          ? "Open View Site 'LAN Topologies & Ping' and click 'Cut 1 Cable' across Bus, Ring, and Star to see fault tolerance live!"
          : "Coba buka View Site 'Topologi LAN & Ping' lalu klik 'Putus 1 Kabel' pada Bus, Ring, & Star — bedanya langsung kelihatan nyata!",
        whyMatters: en
          ? "Mastering Ports, Firewalls, LAN Topologies, MAC, and Ping lets you map network attack surfaces and lock down exposed ports!"
          : "Paham Port, Firewall, Topologi LAN, MAC, dan Ping membantu kamu membaca peta serangan jaringan dan menutup celah port terbuka di server!",
        pillCommands: en
          ? [
              ["scan 10.10.2.50", "Scan open ports & firewall states in the legal sandbox"],
              ["ping 10.10.2.50", "Send ICMP Echo probes to test host availability & RTT"],
              ["ufw status", "Inspect active ALLOW / DENY Firewall rules"]
            ]
          : [
              ["scan 10.10.2.50", "Memindai port terbuka & status firewall di lab legal"],
              ["ping 10.10.2.50", "Mengirim paket ICMP Echo untuk mengecek host hidup & latensi"],
              ["ufw status", "Melihat daftar aturan Firewall ALLOW / DENY aktif"]
            ],
        tableTitle: en ? "Protocol Comparison: TCP vs UDP" : "Perbandingan Protokol: TCP vs UDP",
        tableHeaders: en ? ["Aspect", "TCP (Reliable)", "UDP (Fast)"] : ["Aspek", "TCP (Andal)", "UDP (Cepat)"],
        tableRows: en
          ? [
              ["Handshake", "Mandatory 3-Way Handshake", "Connectionless (send immediately)"],
              ["Common Ports", "SSH (22), HTTPS (443)", "DNS (53), Video / Gaming"],
              ["Firewalling", "Stateful connection tracking", "Needs strict rate/spoof filters"]
            ]
          : [
              ["Handshake", "3-Way Handshake wajib", "Connectionless (langsung kirim)"],
              ["Contoh Port", "SSH (22), HTTPS (443)", "DNS (53), Streaming / Gaming"],
              ["Firewall", "Bisa difilter stateful", "Rawan spoofing bila tanpa aturan"]
            ],
        primaryViewSite: { kind: "site-lan", cta: en ? "📡 View Site: LAN Topologies, MAC & Ping" : "📡 View Site: Topologi LAN, MAC & Ping" }
      };
    case 3:
    case 4:
      return {
        warmupStatement: en
          ? "HTTP status code 403 means the server understood the request but refused access due to permissions."
          : "Status kode HTTP 403 berarti permintaan dipahami server tetapi aksesnya ditolak karena tidak berizin.",
        warmupTruth: true,
        warmupWhy: en
          ? "True! 403 Forbidden denies unauthorized access, whereas 404 means the page was not found."
          : "Benar! 403 Forbidden menolak akses, sementara 404 artinya halaman tidak ditemukan.",
        proTip: en
          ? "In View Site 'How HTTP Works', try GET /admin without a Cookie, then send Cookie: role=admin to see the raw difference live!"
          : "Di View Site 'Cara Kerja HTTP', coba akses GET /admin tanpa Cookie lalu tambahkan Cookie: role=admin untuk melihat bedanya secara langsung!",
        whyMatters: en
          ? "90% of Web Security flaws (OWASP, IDOR, Auth Bypass, XSS) stem from misconfigured HTTP Headers, Cookies, and Status Codes!"
          : "90% celah Web Security (OWASP, IDOR, Auth Bypass, XSS) terjadi karena salah paham cara kerja HTTP Headers, Cookies, dan Status Codes!",
        pillCommands: en
          ? [
              ["curl -i https://siberpress.lab", "Send HTTP request & display full Response Headers"],
              ["curl -i https://siberpress.lab/ws", "Inspect WebSocket 101 Switching Protocols upgrade"],
              ["devtools inspect", "Inspect simulated Chrome DevTools Network & WASM log"]
            ]
          : [
              ["curl -i https://siberpress.lab", "Mengirim HTTP request & menampilkan seluruh Response Headers"],
              ["curl -i https://siberpress.lab/ws", "Menguji upgrade protokol real-time WebSocket 101"],
              ["devtools inspect", "Mengaudit simulasi Network & biner WASM Chrome DevTools"]
            ],
        tableTitle: en ? "Comparison: HTTP vs HTTPS vs WebSocket" : "Perbandingan: HTTP vs HTTPS vs WebSocket",
        tableHeaders: en ? ["Protocol", "Security", "Communication Pattern"] : ["Protokol", "Keamanan", "Pola Komunikasi"],
        tableRows: en
          ? [
              ["HTTP (80)", "Plaintext (sniffable)", "One-way Request -> Response"],
              ["HTTPS (443)", "TLS/SSL Encrypted", "Encrypted Request -> Response"],
              ["WSS", "TLS Encrypted", "Full-duplex real-time (terminal/chat)"]
            ]
          : [
              ["HTTP (80)", "Teks polos (rawan sadap)", "Request -> Response satu arah"],
              ["HTTPS (443)", "Terenkripsi TLS/SSL", "Request -> Response aman"],
              ["WSS", "Terenkripsi TLS", "Full-duplex real-time (terminal/chat)"]
            ],
        primaryViewSite: { kind: "site-http", cta: en ? "🌍 View Site: How HTTP Works & Headers" : "🌍 View Site: Cara Kerja HTTP & Headers" }
      };
    case 5:
      return {
        warmupStatement: en
          ? "The `>` operator appends text to the end of a file without deleting existing contents."
          : "Operator `>` menambahkan teks ke akhir file tanpa menghapus isi lama.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! Single `>` OVERWRITES the entire file. Use `>>` (double arrow) to append safely!"
          : "Salah! `>` MENIMPA seluruh isi file lama. Gunakan `>>` (dua panah) untuk menambahkan baris baru dengan aman!",
        proTip: en
          ? "Press UP/DOWN arrows in the terminal to cycle command history, and TAB for instant autocomplete!"
          : "Gunakan tombol panah ATAS/BAWAH di terminal untuk mengulang perintah sebelumnya, dan tombol TAB untuk melengkapi otomatis!",
        whyMatters: en
          ? "Nearly every cloud server, Docker container, and SOC appliance runs Linux — mastering ls/cd/cat/pwd/grep is an essential superpower!"
          : "Hampir seluruh server cloud, container Docker, dan perangkat SOC berjalan di Linux — menguasai ls/cd/cat/pwd/grep adalah superpower wajib!",
        pillCommands: en
          ? [
              ["ls -la", "List all files, hidden dotfiles, and permissions"],
              ["pwd", "Print Working Directory — 'where am I right now?'"],
              ["cat .secret_notes", "Read and print a text file straight to terminal"],
              ["grep FLAG .secret_notes", "Filter specific keywords across hundreds of log lines!"]
            ]
          : [
              ["ls -la", "Menampilkan seluruh file, dotfile tersembunyi & izin akses"],
              ["pwd", "Print Working Directory — 'sedang di folder mana aku sekarang?'"],
              ["cat .secret_notes", "Membaca dan menampilkan isi berkas teks ke terminal"],
              ["grep FLAG .secret_notes", "Mencari kata kunci tertentu di dalam ratusan baris log!"]
            ],
        tableTitle: en ? "Essential Shell Operators: `>` vs `>>` vs `&&`" : "Operator Shell Wajib: `>` vs `>>` vs `&&`",
        tableHeaders: en ? ["Operator", "Meaning", "Example"] : ["Operator", "Arti Singkat", "Contoh Nyata"],
        tableRows: en
          ? [
              [">", "Overwrite target file", "echo hello > notes.txt"],
              [">>", "Append safely to end of file", "echo line2 >> notes.txt"],
              ["&&", "Run 2nd command only if 1st succeeds", "mkdir lab && cd lab"]
            ]
          : [
              [">", "Timpa isi file target", "echo halo > catatan.txt"],
              [">>", "Tambahkan ke baris akhir (aman)", "echo baris2 >> catatan.txt"],
              ["&&", "Jalankan perintah ke-2 jika ke-1 sukses", "mkdir lab && cd lab"]
            ],
        primaryViewSite: null
      };
    case 8:
    case 12:
    case 13:
    case 14:
      return {
        warmupStatement: en
          ? "Rust requires a background Garbage Collector to clean up Heap memory at runtime."
          : "Rust membutuhkan Garbage Collector di latar belakang untuk membersihkan memori.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! Rust enforces Ownership & Borrowing at compile time — 100% Garbage-Collector-free and buffer-overflow-free!"
          : "Salah! Rust memakai sistem Ownership & Borrowing saat kompilasi sehingga 100% bebas Garbage Collector & bebas buffer overflow!",
        proTip: en
          ? "Open View Site 'Crypto & Code Runner' -> Code Runner tab to run sandboxed Python & Rust snippets with the green Run Code button!"
          : "Buka View Site 'Kripto & Code Runner' -> tab Code Runner untuk langsung menguji skrip Python & Rust dengan tombol hijau Run Code!",
        whyMatters: en
          ? "Python excels at fast security automation & log parsing, while Rust powers memory-safe backends, WASM sandboxes, and Firecracker MicroVMs!"
          : "Python dipakai untuk skrip otomasi recon & analisis log cepat, sedangkan Rust membangun sistem backend, WASM, & microVM tahan celah memori!",
        pillCommands: en
          ? [
              ["python3 detect_bruteforce.py", "Run automated Python SSH brute-force log parser"],
              ["cargo test", "Execute all Rust unit tests automatically"],
              ["wasm build", "Inspect Rust -> WebAssembly (.wasm) release compilation"]
            ]
          : [
              ["python3 detect_bruteforce.py", "Menjalankan skrip otomasi & parsing log Python"],
              ["cargo test", "Menjalankan seluruh unit test Rust secara otomatis"],
              ["wasm build", "Mengompilasi kode Rust aman menjadi modul WebAssembly (.wasm)"]
            ],
        tableTitle: en ? "Comparison: Rust Ownership vs GC Languages" : "Perbandingan: Rust Ownership vs Bahasa GC",
        tableHeaders: en ? ["Aspect", "Rust (Ownership)", "GC Languages"] : ["Aspek", "Rust (Ownership)", "Bahasa dengan GC"],
        tableRows: en
          ? [
              ["Latency Pauses", "Zero stop-the-world pauses", "Periodic GC pause cycles"],
              ["Memory Safety", "Verified at compile time", "Checked at runtime"],
              ["WASM Binary Size", "Compact & lightning fast", "Often ships heavy runtimes"]
            ]
          : [
              ["Jeda Latency", "Nol jeda stop-the-world", "Ada siklus pause GC"],
              ["Keamanan Memori", "Dicek compiler sebelum jalan", "Dicek saat runtime"],
              ["Ukuran WASM", "Sangat ramping & cepat", "Sering membawa runtime besar"]
            ],
        primaryViewSite: { kind: "site-crypto", cta: en ? "🐍/🦀 View Site: Mini Code Runner & Crypto" : "🐍/🦀 View Site: Mini Code Runner & Kripto" }
      };
    case 16:
      return {
        warmupStatement: en
          ? "Base64 is a secure cryptographic encryption algorithm suitable for storing user passwords."
          : "Base64 adalah algoritma enkripsi kriptografi yang aman untuk menyimpan password pengguna.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! Base64 is plain reversible encoding with NO key. Passwords must be hashed with Argon2id + random salt!"
          : "Salah! Base64 hanyalah encoding yang bisa dibalik tanpa kunci. Password wajib di-hash dengan Argon2id + salt acak!",
        proTip: en
          ? "Drag the Shift slider inside View Site 'Visual Cryptography' to watch the A–Z Caesar alphabet shift in real time!"
          : "Geser slider Shift di View Site 'Kripto & Code Runner' untuk melihat pergeseran alfabet Caesar A–Z secara real-time!",
        whyMatters: en
          ? "Confusing Encoding, Hashing, and Encryption is one of the top root causes of real-world credential breaches!"
          : "Salah membedakan Encoding, Hashing, dan Enkripsi adalah penyebab utama kebocoran jutaan password database di dunia nyata!",
        pillCommands: en
          ? [
              ["sha256 siberpress", "Compute a deterministic one-way SHA-256 fingerprint"],
              ["b64encode siberpress", "Encode text into reversible Base64 format"],
              ["b64decode U2liZXJQcmVzcw==", "Decode Base64 text without needing any secret key"]
            ]
          : [
              ["sha256 siberpress", "Menghitung sidik jari hash SHA-256 satu arah"],
              ["b64encode siberpress", "Mengubah teks menjadi format encoding Base64"],
              ["b64decode U2liZXJQcmVzcw==", "Mengembalikan teks Base64 tanpa membutuhkan kunci"]
            ],
        tableTitle: en ? "Essential Distinction: Encoding vs Hashing vs Encryption" : "Perbandingan Wajib: Encoding vs Hashing vs Enkripsi",
        tableHeaders: en ? ["Technique", "Reversible?", "Primary Purpose"] : ["Teknik", "Bisa Dibalik?", "Kegunaan Utama"],
        tableRows: en
          ? [
              ["Encoding (Base64)", "Yes, no key needed", "Safe text data transport"],
              ["Hashing (Argon2/SHA)", "No (one-way)", "Integrity checks & passwords"],
              ["Encryption (AES/TLS)", "Yes, requires key", "Confidentiality in transit/rest"]
            ]
          : [
              ["Encoding (Base64)", "Ya, tanpa kunci", "Transport data teks aman"],
              ["Hashing (Argon2/SHA)", "Tidak (satu arah)", "Verifikasi integritas & password"],
              ["Enkripsi (AES/TLS)", "Ya, wajib punya kunci", "Kerahasiaan data transit & simpan"]
            ],
        primaryViewSite: { kind: "site-crypto", cta: en ? "🔐 View Site: Visual Cryptography & Cipher" : "🔐 View Site: Kriptografi Visual & Cipher" }
      };
    case 17:
      return {
        warmupStatement: en
          ? "An email's Display Name guarantees the message truly came from an official bank."
          : "Tampilan nama pengirim email (Display Name) selalu membuktikan bahwa email itu asli dari bank resmi.",
        warmupTruth: false,
        warmupWhy: en
          ? "False! Display Names are trivially spoofed. Always inspect the real domain, Reply-To header, URLs, and attachment extensions!"
          : "Salah! Display Name mudah dipalsukan. Selalu periksa alamat domain asli, Reply-To header, URL tujuan, & ekstensi lampiran!",
        proTip: en
          ? "Open View Site 'Phishing Inspector' and click all three yellow circles (1)(2)(3) directly on the email to inspect every red flag!"
          : "Buka View Site 'Inspektor Phishing' dan klik ketiga lingkaran kuning (1)(2)(3) langsung di atas email untuk melihat red flag-nya!",
        whyMatters: en
          ? "Over 80% of real-world breaches start with either 1 phishing email or an OWASP web vulnerability!"
          : "Lebih dari 80% insiden peretasan perusahaan berawal dari 1 email phishing atau celah aplikasi web OWASP!",
        pillCommands: en
          ? [
              ["owasp test", "Audit SQLi, XSS, and IDOR flaws in the isolated test app"],
              ["owasp patch all", "Apply Blue Team fixes (sqlx, CSP, ownership checks)"]
            ]
          : [
              ["owasp test", "Menguji celah SQLi, XSS & IDOR pada aplikasi lab terisolasi"],
              ["owasp patch all", "Menambal ketiga celah OWASP sebagai Blue Team"]
            ],
        tableTitle: en ? "Web & Social Attacks: Phishing vs SQLi vs XSS" : "Perbandingan Serangan Web & Sosial: Phishing vs SQLi",
        tableHeaders: en ? ["Attack", "Primary Target", "Core Defense"] : ["Serangan", "Target Utama", "Pertahanan Kunci"],
        tableRows: en
          ? [
              ["Phishing / BEC", "Humans (Spoofed domain, Macros)", "SPF/DKIM, Reply-To audit, MFA"],
              ["SQL Injection", "Unsafe database queries", "Parameterized Queries (`sqlx`)"],
              ["XSS", "Victim browser via scripts", "HTML Escaping & strict CSP"]
            ]
          : [
              ["Phishing / BEC", "Manusia (Domain spoof, Macro)", "Cek SPF/DKIM, Reply-To, MFA"],
              ["SQL Injection", "Query database tidak aman", "Parameterized Query (`sqlx`)"],
              ["XSS", "Browser korban via skrip", "Escape HTML & Header CSP"]
            ],
        primaryViewSite: { kind: "site-phishing", cta: en ? "🔍 Investigate: Phishing Inspector (1)(2)(3)" : "🔍 Investigate: Inspektor Phishing (1)(2)(3)" }
      };
    case 18:
      return {
        warmupStatement: en
          ? "JPG photos from phones/cameras can automatically embed GPS coordinates and camera models inside EXIF metadata."
          : "Foto JPG dari kamera/HP dapat menyimpan koordinat GPS dan model kamera secara otomatis di dalam metadata EXIF.",
        warmupTruth: true,
        warmupWhy: en
          ? "True! Forensic tools like `exiftool` and `pdfinfo` regularly expose document authors and exact photo locations!"
          : "Benar! Tool forensik seperti `exiftool` dan `pdfinfo` sering membongkar pembuat dokumen maupun lokasi foto bukti!",
        proTip: en
          ? "Open View Site 'Forensics EXIF/GPS Lab' to inspect ransom-letter.pdf and bukti-foto.jpg without altering SHA-256!"
          : "Buka View Site 'Lab Forensik EXIF/GPS' untuk menginspeksi ransom-letter.pdf dan bukti-foto.jpg tanpa merusak SHA-256!",
        whyMatters: en
          ? "Digital Forensics & Incident Response (DFIR) analysts rely on file metadata, integrity hashes, and hardened container/MicroVM isolation!"
          : "Analis Digital Forensics & Incident Response (DFIR) mengandalkan metadata file, hash integritas, dan isolasi container/MicroVM!",
        pillCommands: en
          ? [
              ["ps aux", "Inspect running Linux processes to spot rogue miners"],
              ["sudo -l", "Audit elevated root command permissions (PrivEsc check)"],
              ["docker audit", "Review container security & Firecracker isolation"]
            ]
          : [
              ["ps aux", "Melihat proses Linux aktif untuk mendeteksi rogue miner"],
              ["sudo -l", "Mengaudit izin eksekusi root (cek celah PrivEsc)"],
              ["docker audit", "Memeriksa hardening container & isolasi Firecracker"]
            ],
        tableTitle: en ? "Isolation Comparison: Docker Container vs Firecracker MicroVM" : "Perbandingan Isolasi: Docker Container vs Firecracker MicroVM",
        tableHeaders: en ? ["Aspect", "Docker Container", "Firecracker MicroVM (Rust)"] : ["Aspek", "Docker Container", "Firecracker MicroVM (Rust)"],
        tableRows: en
          ? [
              ["OS Kernel", "Shares host Linux kernel", "Dedicated guest kernel via KVM"],
              ["Security Isolation", "Good (`--cap-drop ALL`)", "Very high (multi-tenant safe)"],
              ["Boot Time", "Milliseconds", "~125ms (lightweight & isolated)"]
            ]
          : [
              ["Kernel OS", "Berbagi kernel host Linux", "Kernel terpisah via KVM"],
              ["Isolasi Keamanan", "Baik (--cap-drop ALL)", "Sangat tinggi (multi-tenant)"],
              ["Waktu Boot", "Milidetik", "~125 milidetik (ringan & aman)"]
            ],
        primaryViewSite: { kind: "site-forensics", cta: en ? "🧪 View Site: Forensics EXIF/PDF + GPS" : "🧪 View Site: Lab Forensik EXIF/PDF + GPS" }
      };
    default:
      return {
        warmupStatement: en
          ? "Learn-by-Building works best when you run live commands and inspect real errors inside an isolated sandbox."
          : "Prinsip Learn-by-Building mewajibkan kita langsung mencoba perintah & memahami error nyata di sandbox terisolasi.",
        warmupTruth: true,
        warmupWhy: en
          ? "True! Watching live network packets, SIEM logs, and terminal outputs builds far deeper intuition than passive reading."
          : "Benar! Melihat langsung paket jaringan, log SIEM, dan output terminal jauh lebih melekat daripada sekadar menghafal teori.",
        proTip: en
          ? "Open Echo Mentor in the bottom-left anytime as a docked 3rd column for step-by-step nudges without spoiling flags!"
          : "Kamu bisa membuka Echo Mentor di pojok kiri bawah sebagai kolom ke-3 permanen kapan saja kalau butuh bantuan tanpa spoiler!",
        whyMatters: en
          ? "Combining Red Team (ethical testing) and Blue Team (defense & secure architecture) prepares you for real-world incidents!"
          : "Menggabungkan pemahaman Red Team (serang etis) dan Blue Team (pertahanan & arsitektur sistem aman) membuatmu siap menghadapi insiden nyata!",
        pillCommands: en
          ? [
              ["help", "Display all available Rust WASM sandbox commands"],
              ["scan", "Scan open ports & services on the active lab topology"],
              ["ls -la", "Explore mission files & clues in the virtual filesystem"]
            ]
          : [
              ["help", "Menampilkan seluruh perintah sandbox Rust WASM yang tersedia"],
              ["scan", "Memindai port & layanan pada topologi lab aktif"],
              ["ls -la", "Menjelajahi berkas & petunjuk misi di filesystem virtual"]
            ],
        tableTitle: en ? "Cyber Team Roles: Red Team vs Blue Team" : "Perbandingan Peran Tim Siber: Red Team vs Blue Team",
        tableHeaders: en ? ["Aspect", "Red Team (Offensive)", "Blue Team (Defensive)"] : ["Aspek", "Red Team (Ofensif)", "Blue Team (Defensif)"],
        tableRows: en
          ? [
              ["Primary Focus", "Find & ethically test weaknesses", "SIEM detection, SOC triage & patching"],
              ["Core Tools", "Scanner, Curl, SiberScan, CTF", "Firewall, SIEM, Threat Hunt, Rust"],
              ["End Goal", "Prove real risk ethically", "Harden system resilience"]
            ]
          : [
              ["Fokus Utama", "Menemukan & menguji celah legal", "Deteksi SIEM, triase SOC, & patching"],
              ["Alat Andalan", "Scanner, Curl, SiberScan, CTF", "Firewall, SIEM, Threat Hunt, Rust"],
              ["Tujuan Akhir", "Buktikan risiko nyata secara etis", "Memperkuat ketahanan sistem"]
            ],
        primaryViewSite: modNum === 6 ? { kind: "site-lan", cta: en ? "📡 View Site: LAN Topologies & Ping" : "📡 View Site: Topologi LAN & Ping" } : null
      };
  }
}

export function renderLearnRoomPane(
  pane: HTMLElement,
  state: UiStateSnapshot,
  activeModuleId: string,
  room: LearnRoomState,
  splitVisible: boolean,
  handlers: LearnRoomHandlers
): void {
  const mod = state.modules.find((m) => m.id === activeModuleId) ?? state.modules[0];
  if (!mod) return;

  const solvedFlags = new Set(state.progress.solved_flags);
  const solvedQuizzes = new Set(state.progress.solved_quizzes);
  const solvedGuided = new Set(state.progress.solved_guided);
  const completedTasks = new Set(state.progress.completed_tasks);
  const bookmarked = state.progress.bookmarked_modules.includes(mod.id);
  const hintCount = room.hintLevelByModule[mod.id] ?? 0;
  const extra = getModulePedagogy(mod.number);
  const warmup = room.warmupAnswerByModule[mod.id];
  const whyOpen = Boolean(room.whyOpenByModule[mod.id]);

  const modGuided = state.interactive_sites.guided_questions.filter((q) => q.module_id === mod.id);

  const t1Done = completedTasks.has(`${mod.id}:t1`);
  const t2Done =
    completedTasks.has(`${mod.id}:t2`) ||
    (modGuided.length > 0 && modGuided.every((g) => solvedGuided.has(g.id)));
  const t3Done = mod.quizzes.length > 0 && mod.quizzes.every((q) => solvedQuizzes.has(q.id));
  const t4Done = mod.flags.length > 0 && mod.flags.every((f) => solvedFlags.has(f.id));
  const tasksDoneCount = [t1Done, t2Done, t3Done, t4Done].filter(Boolean).length;
  const roomPct = Math.round((tasksDoneCount / 4) * 100);

  const modIdx = state.modules.findIndex((m) => m.id === mod.id);
  const prevMod = modIdx > 0 ? state.modules[modIdx - 1] : null;
  const nextMod = modIdx < state.modules.length - 1 ? state.modules[modIdx + 1] : null;

  const activeTargetIp = state.network.nodes.find((n) => n.role === "server")?.ip ?? "10.10.2.50";

  const tierMods = state.modules.filter((m) => m.tier_num === mod.tier_num);
  const tierSwitchHtml = [1, 2, 3, 4, 5, 6]
    .map((tierN) => {
      const first = state.modules.find((m) => m.tier_num === tierN);
      return `<button type="button" class="tier-pill ${tierN === mod.tier_num ? "active" : ""}" data-jump-mod="${first?.id ?? "modul-0"}">T${tierN}</button>`;
    })
    .join("");

  const modPillsHtml = tierMods
    .map((m) => {
      const done = m.flags.every((f) => solvedFlags.has(f.id));
      return `<button type="button" class="mod-pill ${m.id === mod.id ? "active" : ""} ${done ? "done" : ""}" data-jump-mod="${m.id}">${done ? "✓ " : ""}M${m.number}</button>`;
    })
    .join("");

  const expChipsHtml = mod.experiments
    .map(
      (cmd) => `
        <button type="button" class="exp-chip" data-run-cmd="${escapeAttr(cmd)}">
          <span class="exp-play">▶</span>
          <code>${escapeHtml(cmd)}</code>
        </button>`
    )
    .join("");

  const guidedQuestionsHtml =
    modGuided.length > 0
      ? `
        <div class="gq-section">
          <div class="gq-divider"><span>${t("ANSWER THE QUESTIONS BELOW (LINKED TO VIEW SITE / TERMINAL)", "JAWAB PERTANYAAN DI BAWAH (TERHUBUNG KE VIEW SITE / TERMINAL)")}</span></div>
          ${modGuided
            .map((g) => {
              const isSolved = solvedGuided.has(g.id);
              const fb = room.guidedFeedback[g.id];
              const hintShown = Boolean(room.guidedHintsOpen[g.id]);
              return `
                <div class="gq-item ${isSolved ? "solved" : ""}">
                  <div class="gq-prompt">${escapeHtml(g.prompt)}</div>
                  <div class="gq-mask-row">${t("Answer format:", "Format jawaban:")} <code>${escapeHtml(g.answer_mask)}</code> ${isSolved ? t("· ✓ CORRECT (+25 XP)", "· ✓ BENAR (+25 XP)") : ""}</div>
                  <form class="gq-form" data-gq-form="${g.id}">
                    <input
                      type="text"
                      name="ans"
                      value="${isSolved ? escapeAttr(g.expected_answer) : ""}"
                      placeholder="${escapeAttr(g.answer_mask)}"
                      ${isSolved ? "disabled" : ""}
                      autocomplete="off"
                    />
                    <button type="submit" class="btn-primary gq-check" ${isSolved ? "disabled" : ""}>
                      ${isSolved ? t("✓ CORRECT", "✓ BENAR") : t("CHECK ANSWER", "CEK JAWABAN")}
                    </button>
                    <button type="button" class="btn-outline gq-hint-btn" data-gq-hint="${g.id}" title="${t("Toggle hint", "Petunjuk parameter")}">💡</button>
                    ${
                      g.linked_site_id
                        ? `<button type="button" class="btn-mini gq-site-btn" data-open-vsite="${g.linked_site_id}">🌐 VIEW SITE</button>`
                        : ""
                    }
                  </form>
                  ${hintShown ? `<div class="gq-hint-box">💡 <strong>${t("Hint:", "Petunjuk:")}</strong> ${escapeHtml(g.hint)}</div>` : ""}
                  ${fb ? `<div class="quiz-fb ${fb.ok ? "ok" : "err"}">${escapeHtml(fb.text)}</div>` : ""}
                </div>`;
            })
            .join("")}
        </div>`
      : "";

  const quizzesHtml = mod.quizzes
    .map((q, qIdx) => {
      const fb = room.quizFeedback[q.id];
      const alreadySolved = solvedQuizzes.has(q.id);
      const opts = q.options
        .map(
          (opt, oIdx) => `
            <button type="button" class="quiz-opt" data-qid="${q.id}" data-oidx="${oIdx}">
              <span class="opt-letter">${String.fromCharCode(65 + oIdx)}</span>
              <span>${formatRichText(opt, state.glossary)}</span>
            </button>`
        )
        .join("");

      return `
        <div class="quiz-card ${alreadySolved ? "solved" : ""}">
          <div class="quiz-q">
            <span class="quiz-num">${t("QUESTION", "SOAL")} ${qIdx + 1} ${alreadySolved ? t("· ✓ CORRECT (+25 XP)", "· ✓ BENAR (+25 XP)") : ""}</span>
            <p>${formatRichText(q.prompt, state.glossary)}</p>
          </div>
          <div class="quiz-opts">${opts}</div>
          ${fb ? `<div class="quiz-fb ${fb.ok ? "ok" : "err"}">${formatRichText(fb.text, state.glossary)}</div>` : ""}
        </div>`;
    })
    .join("");

  const missionsHtml = mod.flags
    .map((f) => {
      const done = solvedFlags.has(f.id);
      return `
        <div class="mission-card ${done ? "done" : ""}">
          <div class="mission-top">
            <span class="team-tag team-${f.team.toLowerCase().replace(/[^a-z0-9]/g, "")}">${escapeHtml(f.team)}</span>
            <span class="mission-xp">${done ? t("✓ COMPLETE", "✓ SELESAI") : `+${f.xp} XP`}</span>
          </div>
          <h4>${escapeHtml(f.title)}</h4>
          <p>${formatRichText(f.description, state.glossary)}</p>
          <div class="flag-mask">${t("Answer format:", "Format jawaban:")} <code>${escapeHtml(f.flag_pattern)}</code></div>
        </div>`;
    })
    .join("");

  const hintsHtml = mod.hints
    .slice(0, hintCount)
    .map(
      (h, idx) => `
        <div class="hint-item">
          <span class="hint-lvl">${t("HINT", "PETUNJUK")} #${idx + 1}</span>
          <p>${formatRichText(h, state.glossary)}</p>
        </div>`
    )
    .join("");

  const shortcutBtns: string[] = [];
  if (extra.primaryViewSite) {
    shortcutBtns.push(
      `<button type="button" class="btn-primary vsite-launch-btn" data-open-vsite="${extra.primaryViewSite.kind}">${escapeHtml(extra.primaryViewSite.cta)}</button>`
    );
  }
  if (mod.number === 0 || mod.number === 11) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-3d-shortcut">⚙ ${t("OPEN 3D COLD BOOT LAB (7+3)", "BUKA LAB 3D COLD BOOT (7+3)")}</button>`
    );
  }
  if (mod.number === 1 || mod.number === 6 || mod.number === 16) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-osint-shortcut">🔎 SIBERSCAN / CVE</button>`
    );
  }
  if (mod.number === 19 || mod.number === 20) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-ai-shortcut">🤖 AI AGENT + INSPECTOR</button>`
    );
  }
  if (mod.number === 19) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline shortcut-btn" id="btn-open-builder-shortcut">🛠 CUSTOM LAB BUILDER</button>`
    );
  }
  const extraLabShortcut =
    shortcutBtns.length > 0 ? `<div class="shortcut-row">${shortcutBtns.join("")}</div>` : "";

  const pillTableHtml = `
    <div class="pill-cmd-table">
      <div class="pill-cmd-head">⌨ ${t("KEY COMMANDS TABLE (CLICK ANY GREEN PILL TO RUN!)", "TABEL PERINTAH KUNCI (KLIK PILL HIJAU UNTUK JALANKAN!)")}</div>
      ${extra.pillCommands
        .map(
          ([cmd, desc]) => `
          <div class="pill-cmd-row">
            <button type="button" class="green-cmd-pill" data-run-cmd="${escapeAttr(cmd)}" title="${t("Click to run in terminal", "Klik untuk jalankan di terminal")}">▶ ${escapeHtml(cmd)}</button>
            <span>${escapeHtml(desc)}</span>
          </div>`
        )
        .join("")}
    </div>`;

  const cmpTableHtml = `
    <div class="cmp-table-wrap">
      <div class="cmp-table-title">📊 ${escapeHtml(extra.tableTitle)}</div>
      <table class="cmp-table">
        <thead>
          <tr>
            <th>${escapeHtml(extra.tableHeaders[0])}</th>
            <th>${escapeHtml(extra.tableHeaders[1])}</th>
            <th>${escapeHtml(extra.tableHeaders[2])}</th>
          </tr>
        </thead>
        <tbody>
          ${extra.tableRows
            .map(
              (r) =>
                `<tr><td><strong>${escapeHtml(r[0])}</strong></td><td>${escapeHtml(r[1])}</td><td>${escapeHtml(r[2])}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>`;

  const warmupHtml = `
    <div class="tf-warmup">
      <span class="tf-kicker">⚡ ${t("QUICK WARM-UP (TRUE / FALSE)", "PEMANASAN CEPAT (BENAR / SALAH)")}</span>
      <p>${escapeHtml(extra.warmupStatement)}</p>
      <div class="tf-btns">
        <button type="button" class="btn-outline ${warmup?.picked === true ? "active-solid" : ""}" data-warmup="true">✓ ${t("TRUE", "BENAR")}</button>
        <button type="button" class="btn-outline ${warmup?.picked === false ? "active-solid" : ""}" data-warmup="false">✕ ${t("FALSE", "SALAH")}</button>
      </div>
      ${
        warmup
          ? `<div class="quiz-fb ${warmup.ok ? "ok" : "err"}">${warmup.ok ? t("✓ Spot on! ", "✓ Tepat! ") : t("✕ Not quite — ", "✕ Belum tepat — ")}${escapeHtml(extra.warmupWhy)}</div>`
          : ""
      }
    </div>`;

  pane.innerHTML = `
    <div class="room-top-nav">
      <button type="button" class="link-btn" id="btn-back-dash">← Dashboard</button>
      <div class="room-quick-tiers">${tierSwitchHtml}</div>
      <div class="room-quick-mods">${modPillsHtml}</div>
    </div>

    <div class="active-machine-bar">
      <div class="am-left">
        <span class="am-dot"></span>
        <span><strong>WASM LAB:</strong> ON</span>
        <span class="am-ip">${t("Target IP:", "IP Target:")} <code>${escapeHtml(activeTargetIp)}</code></span>
        <button type="button" class="am-btn" id="btn-copy-ip">${room.copiedIpFlash ? t("✓ COPIED", "✓ TERSALIN") : "📋 COPY IP"}</button>
      </div>
      <div class="am-right">
        <button type="button" class="am-btn" id="btn-toggle-split">${splitVisible ? t("— HIDE SPLIT VIEW", "— SEMBUNYIKAN SPLIT VIEW") : t("◧ SHOW SPLIT VIEW", "◧ TAMPILKAN SPLIT VIEW")}</button>
      </div>
    </div>

    <div class="room-header-box">
      <div class="room-header-top">
        <span class="article-kicker">${escapeHtml(mod.tier)}</span>
        <div class="room-header-actions">
          <button type="button" class="btn-mini ${bookmarked ? "saved-pill" : ""}" id="btn-room-bookmark">
            ${bookmarked ? t("★ SAVED", "★ DISIMPAN") : t("☆ SAVE", "☆ SIMPAN")}
          </button>
          <button type="button" class="btn-mini mentor-pill" id="btn-open-echo">
            👾 ECHO MENTOR
          </button>
        </div>
      </div>
      <h1 class="article-title">${t("Module", "Modul")} ${mod.number}: <em>${escapeHtml(mod.title)}</em></h1>
      <p class="article-subtitle">${escapeHtml(mod.subtitle)}</p>

      <div class="room-progress-bar">
        <div class="room-progress-meta">
          <span>${t("LEARN ROOM PROGRESS", "PROGRES RUANG BELAJAR")}</span>
          <strong>${roomPct}% (${tasksDoneCount}/4 ${t("Tasks", "Task")})</strong>
        </div>
        <div class="room-progress-track">
          <div class="room-progress-fill" style="width:${roomPct}%"></div>
        </div>
      </div>
    </div>

    <div class="task-accordion">
      ${renderTaskCard(
        1,
        t("Concept, Analogy, Command Table & Warm-Up", "Konsep, Analogi, Tabel Perintah & Pemanasan"),
        t1Done,
        room.openTask === 1,
        false,
        `<div class="glossary-tip">💡 ${t("Dotted underlined terms are <strong>clickable</strong> to open the interactive Glossary!", "Kata bergaris bawah putus-putus bisa <strong>diklik</strong> untuk membuka Glosarium!")}</div>
         <div class="analogy-box">${renderParagraphs(mod.analogy_md, state.glossary)}</div>
         ${pillTableHtml}
         <div class="protip-box"><strong>💡 Pro Tip:</strong> ${escapeHtml(extra.proTip)}</div>
         <div class="why-box">
           <button type="button" class="btn-mini" id="btn-toggle-why">❓ ${t("Why Does This Matter in Real Life?", "Kenapa Ini Penting di Dunia Nyata?")} ${whyOpen ? "▾" : "▸"}</button>
           ${whyOpen ? `<p class="why-text">${escapeHtml(extra.whyMatters)}</p>` : ""}
         </div>
         ${cmpTableHtml}
         ${warmupHtml}
         <div class="task-foot">
           <button type="button" class="btn-primary" id="btn-complete-t1">
             ${t1Done ? t("✓ COMPLETED — CONTINUE TO TASK 2 →", "✓ SELESAI (TANPA JAWABAN) — LANJUT TASK 2 →") : t("✓ MARK COMPLETE & CONTINUE TO TASK 2 →", "✓ TANDAI SELESAI & LANJUT TASK 2 →")}
           </button>
         </div>`
      )}

      ${renderTaskCard(
        2,
        t("Hands-On Lab, Interactive View Site & Guided Questions", "Praktik Langsung, View Site Interaktif & Pertanyaan Panduan"),
        t2Done,
        room.openTask === 2,
        extra.primaryViewSite !== null,
        `<div class="todo-box">
           <strong>${t("What You Need to Do:", "Yang Perlu Kamu Lakukan:")}</strong>
           <ol>
             <li>${
               extra.primaryViewSite
                 ? t(
                     `Click the green button <strong>${escapeHtml(extra.primaryViewSite.cta)}</strong> below to launch the interactive site on the right pane.`,
                     `Klik tombol hijau <strong>${escapeHtml(extra.primaryViewSite.cta)}</strong> di bawah untuk membuka situs interaktif di tab panel kanan.`
                   )
                 : t(
                     "Click at least 1 experiment chip below or type it directly in the terminal on the right.",
                     "Klik minimal 1 perintah eksperimen di bawah atau ketik manual di terminal kanan."
                   )
             }</li>
             <li>${t("Observe live network packets, CLI Mirror & responses directly!", "Amati paket jaringan, CLI Mirror, & hasil respons secara langsung!")}</li>
             <li>${
               modGuided.length > 0
                 ? t(
                     "Answer the underscore-masked questions below using what you find on the right pane!",
                     "Jawab pertanyaan ber-underscore di bawah langsung berdasarkan temuanmu di panel kanan!"
                   )
                 : t(
                     "Proceed to the Check-Understanding Quiz once you inspect the output.",
                     "Lanjutkan ke Kuis Cek Paham setelah memahami outputnya."
                   )
             }</li>
           </ol>
         </div>
         ${extraLabShortcut}
         <div class="exp-list" style="margin-top:10px;">${expChipsHtml}</div>
         ${guidedQuestionsHtml}
         <div class="task-foot">
           <button type="button" class="btn-outline" data-open-task="3">${t("Continue to Understanding Quiz (Task 3) →", "Lanjut ke Kuis Cek Paham (Task 3) →")}</button>
         </div>`
      )}

      ${renderTaskCard(
        3,
        `${t("Check-Understanding Quiz", "Kuis Cek Paham")} (${mod.quizzes.filter((q) => solvedQuizzes.has(q.id)).length}/${mod.quizzes.length})`,
        t3Done,
        room.openTask === 3,
        false,
        `<div class="quiz-stack">${quizzesHtml}</div>
         <div class="task-foot">
           <button type="button" class="btn-outline" data-open-task="4">${t("Continue to Flag Mission (Task 4) →", "Lanjut ke Misi Flag (Task 4) →")}</button>
         </div>`
      )}

      ${renderTaskCard(
        4,
        `${t("Hands-On Mission & Flag Verification", "Misi Praktik & Verifikasi Flag")} (${mod.flags.filter((f) => solvedFlags.has(f.id)).length}/${mod.flags.length})`,
        t4Done,
        room.openTask === 4,
        true,
        `<div class="todo-box">
           <strong>${t("How to Complete the Flag Mission:", "Langkah Menyelesaikan Misi Flag:")}</strong>
           <ol>
             <li>${t("Investigate in the right pane (WASM Terminal / View Site / 3D Lab) until you uncover <code>FLAG{...}</code>.", "Jalankan investigasi di panel kanan (Terminal WASM / View Site / Lab 3D) sampai menemukan kode <code>FLAG{...}</code>.")}</li>
             <li>${t("Paste the exact flag matching the underscore pattern below and press <strong>SUBMIT FLAG</strong>.", "Salin kode flag persis sesuai format underscore kotak di bawah lalu tekan <strong>KIRIM FLAG</strong>.")}</li>
             <li>${t("Stuck? Reveal Progressive Hints step by step or click <strong>ASK ECHO MENTOR</strong>!", "Buntu? Buka Progressive Hints bertahap atau klik <strong>TANYA ECHO MENTOR</strong>!")}</li>
           </ol>
         </div>
         <div class="mission-stack">${missionsHtml}</div>
         <form class="flag-form" id="flag-form">
           <input type="text" id="flag-input" placeholder="${escapeAttr(mod.flags[0]?.flag_pattern ?? "FLAG{...}")}" autocomplete="off" />
           <button type="submit" class="btn-primary">${t("SUBMIT FLAG", "KIRIM FLAG")}</button>
         </form>
         ${
           room.flagFeedback
             ? `<div class="flag-fb ${room.flagFeedback.ok ? "ok" : "err"}">${escapeHtml(room.flagFeedback.text)}</div>`
             : ""
         }
         <div class="hints-box">
           <div class="hints-head">
             <span>PROGRESSIVE HINTS (${hintCount}/${mod.hints.length})</span>
             <div class="hints-head-btns">
               ${
                 hintCount < mod.hints.length
                   ? `<button type="button" class="btn-hint" id="btn-next-hint">${t("REVEAL HINT", "BUKA PETUNJUK")} #${hintCount + 1}</button>`
                   : `<span class="hints-done">${t("All hints revealed", "Semua petunjuk terbuka")}</span>`
               }
               <button type="button" class="btn-mini" id="btn-hint-echo">👾 ${t("ASK ECHO", "TANYA ECHO")}</button>
             </div>
           </div>
           ${hintsHtml}
         </div>`
      )}
    </div>

    <div class="mod-pager">
      ${prevMod ? `<button type="button" class="btn-outline" data-jump-mod="${prevMod.id}">&larr; ${t("Module", "Modul")} ${prevMod.number}</button>` : `<span></span>`}
      ${nextMod ? `<button type="button" class="btn-primary" data-jump-mod="${nextMod.id}">${t("Next: Module", "Lanjut Modul")} ${nextMod.number} &rarr;</button>` : `<button type="button" class="btn-primary" id="btn-finish-dash">${t("Back to Dashboard", "Kembali ke Dashboard")} &rarr;</button>`}
    </div>

    <footer class="legal-footer">
      <strong>${t("Legal & Sandbox:", "Legal & Sandbox:")}</strong> ${t(
        "All SiberPress v4.1 simulations run 100% locally in your browser via Rust WASM (0 bytes sent out, 0 hourly limits, 0 paywall, MIT Open-Source).",
        "Seluruh simulasi SiberPress v4.1 berjalan 100% lokal di browser via Rust WASM (0 byte dikirim keluar, 0 limit jam, 0 paywall, Open-Source MIT)."
      )}
    </footer>
  `;

  pane.querySelector("#btn-back-dash")?.addEventListener("click", handlers.onBackToDashboard);
  pane.querySelector("#btn-finish-dash")?.addEventListener("click", handlers.onBackToDashboard);
  pane.querySelector("#btn-room-bookmark")?.addEventListener("click", () => handlers.onToggleBookmark(mod.id));
  pane.querySelector("#btn-open-echo")?.addEventListener("click", handlers.onOpenEchoTutor);
  pane.querySelector("#btn-hint-echo")?.addEventListener("click", handlers.onOpenEchoTutor);
  pane.querySelector("#btn-toggle-split")?.addEventListener("click", handlers.onToggleSplitView);

  pane.querySelector("#btn-copy-ip")?.addEventListener("click", () => {
    try {
      void navigator.clipboard?.writeText(activeTargetIp);
    } catch {
      // ignore clipboard errors
    }
    room.copiedIpFlash = true;
    handlers.onUiRefresh();
    window.setTimeout(() => {
      room.copiedIpFlash = false;
      handlers.onUiRefresh();
    }, 1400);
  });

  pane.querySelector("#btn-toggle-why")?.addEventListener("click", () => {
    room.whyOpenByModule[mod.id] = !whyOpen;
    handlers.onUiRefresh();
  });

  pane.querySelector("#btn-open-3d-shortcut")?.addEventListener("click", () => handlers.onOpenLab3D("pc-desktop"));
  pane.querySelector("#btn-open-osint-shortcut")?.addEventListener("click", handlers.onOpenOsintMiniApp);
  pane.querySelector("#btn-open-ai-shortcut")?.addEventListener("click", handlers.onOpenAiSandbox);
  pane.querySelector("#btn-open-builder-shortcut")?.addEventListener("click", handlers.onOpenBuilder);

  pane.querySelectorAll<HTMLButtonElement>("[data-open-vsite]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const site = btn.dataset.openVsite as ViewSiteKind;
      if (site) handlers.onOpenViewSite(site);
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-warmup]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = btn.dataset.warmup === "true";
      room.warmupAnswerByModule[mod.id] = { picked, ok: picked === extra.warmupTruth };
      handlers.onUiRefresh();
    });
  });

  pane.querySelectorAll<HTMLFormElement>("[data-gq-form]").forEach((form) => {
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const qid = form.dataset.gqForm ?? "";
      const inp = form.querySelector("input[name='ans']") as HTMLInputElement;
      if (!qid || !inp.value.trim()) return;
      const fb = handlers.onAnswerGuided(qid, inp.value.trim());
      room.guidedFeedback[qid] = {
        ok: fb.ok,
        text: fb.xp_gained > 0 ? `${fb.message} (+${fb.xp_gained} XP)` : fb.message
      };
      handlers.onUiRefresh();
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-gq-hint]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qid = btn.dataset.gqHint ?? "";
      if (qid) {
        room.guidedHintsOpen[qid] = !room.guidedHintsOpen[qid];
        handlers.onUiRefresh();
      }
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-jump-mod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.jumpMod;
      if (id) handlers.onSelectModule(id);
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-open-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const n = Number(btn.dataset.openTask) as 1 | 2 | 3 | 4;
      room.openTask = n;
      handlers.onUiRefresh();
    });
  });

  pane.querySelector("#btn-complete-t1")?.addEventListener("click", () => {
    handlers.onMarkTask1Done(mod.id);
    room.openTask = 2;
    handlers.onUiRefresh();
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-run-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.runCmd;
      if (cmd) handlers.onRunExperiment(mod.id, cmd);
    });
  });

  pane.querySelectorAll<HTMLButtonElement>(".quiz-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qid = btn.dataset.qid ?? "";
      const oidx = Number(btn.dataset.oidx ?? "0");
      handlers.onAnswerQuiz(qid, oidx);
    });
  });

  pane.querySelector("#flag-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const input = pane.querySelector("#flag-input") as HTMLInputElement;
    if (input.value.trim()) handlers.onSubmitFlag(input.value.trim());
  });

  pane.querySelector("#btn-next-hint")?.addEventListener("click", () => {
    room.hintLevelByModule[mod.id] = Math.min(mod.hints.length, hintCount + 1);
    handlers.onUiRefresh();
  });

  pane.querySelectorAll<HTMLButtonElement>(".glossary-term").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const term = btn.dataset.term ?? "";
      const entry = state.glossary.find((g) => g.term.toLowerCase() === term.toLowerCase());
      if (entry) handlers.onOpenGlossaryTerm(entry, btn);
    });
  });
}

function renderTaskCard(
  num: 1 | 2 | 3 | 4,
  title: string,
  done: boolean,
  isOpen: boolean,
  hasInteractiveSite: boolean,
  bodyHtml: string
): string {
  return `
    <div class="task-card ${isOpen ? "open" : ""} ${done ? "done" : ""}">
      <button type="button" class="task-header" data-open-task="${num}">
        <span class="task-check">${done ? "✓" : num}</span>
        <span class="task-title"><strong>Task ${num}</strong> · ${escapeHtml(title)}</span>
        ${hasInteractiveSite ? `<span class="task-site-icon" title="${t("This task includes an Interactive Site / Lab", "Task ini memiliki Situs Interaktif / Lab")}">🌐</span>` : ""}
        <span class="task-chevron">${isOpen ? "▾" : "▸"}</span>
      </button>
      ${isOpen ? `<div class="task-body">${bodyHtml}</div>` : ""}
    </div>`;
}

function renderParagraphs(md: string, glossary: GlossaryEntry[]): string {
  return md
    .split("\n\n")
    .map((para) => `<p>${formatRichText(para, glossary)}</p>`)
    .join("");
}

function formatRichText(text: string, glossary: GlossaryEntry[]): string {
  let safe = escapeHtml(text);
  const codeTokens: string[] = [];
  safe = safe.replace(/`([^`]+)`/g, (_m, inner: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${inner}</code>`);
    return `@@CODE${idx}@@`;
  });
  safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  safe = safe.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
  const parts = safe.split(/(<[^>]+>|@@CODE\d+@@)/g);
  const highlighted = parts
    .map((chunk) => {
      if (chunk.startsWith("<") || chunk.startsWith("@@CODE")) return chunk;
      let out = chunk;
      for (const entry of sorted) {
        const escapedTerm = entry.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`\\b(${escapedTerm})\\b`, "i");
        if (re.test(out)) {
          out = out.replace(
            re,
            `<button type="button" class="glossary-term" data-term="${escapeAttr(entry.term)}">$1</button>`
          );
          break;
        }
      }
      return out;
    })
    .join("");

  let restored = highlighted;
  codeTokens.forEach((tok, idx) => {
    restored = restored.replace(`@@CODE${idx}@@`, tok);
  });
  return restored;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(raw: string): string {
  return escapeHtml(raw).replace(/"/g, "&quot;");
}
