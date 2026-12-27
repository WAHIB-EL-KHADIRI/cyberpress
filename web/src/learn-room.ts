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
  switch (modNum) {
    case 0:
      return {
        warmupStatement: "Data di RAM akan tetap tersimpan permanen meskipun listrik laptop diputus total.",
        warmupTruth: false,
        warmupWhy: "Salah! RAM bersifat volatile (meja kerja sementara), sedangkan SSD/NVMe menyimpan data permanen.",
        proTip: "Di Lab 3D Cold Boot v4.0, klik komponen di atas meja untuk otomatis zoom inspeksi bentuk fisiknya!",
        whyMatters: "Memahami CPU, RAM (Stack/Heap), & Storage adalah fondasi utama untuk mengerti Ownership di Rust, malware in-memory, dan forensik disk!",
        pillCommands: [
          ["uname -a", "Menampilkan info arsitektur CPU & kernel sistem operasi"],
          ["free -h", "Melihat kapasitas RAM terpakai vs tersisa"],
          ["lsblk", "Mendaftar perangkat penyimpanan (NVMe, HDD, partisi)"]
        ],
        tableTitle: "Perbandingan Cepat: Stack vs Heap",
        tableHeaders: ["Aspek", "Stack", "Heap"],
        tableRows: [
          ["Kecepatan", "Sangat cepat (LIFO)", "Lebih fleksibel, alokasi dinamis"],
          ["Ukuran Data", "Tetap saat kompilasi", "Dinamis (Vec, String)"],
          ["Peran di Rust", "Bersih otomatis saat keluar scope", "Dijaga aturan Ownership"]
        ],
        primaryViewSite: null
      };
    case 1:
      return {
        warmupStatement: "DNS berfungsi menerjemahkan nama domain ramah manusia menjadi alamat IP angka.",
        warmupTruth: true,
        warmupWhy: "Benar! Tanpa DNS, kita harus menghafal angka IP seperti 104.21.40.10 setiap kali membuka web.",
        proTip: "Perhatikan kotak hitam CLI Mirror di View Site 'Cara Kerja DNS' — setiap klik GUI langsung memperlihatkan perintah nslookup/dig aslinya!",
        whyMatters: "Hampir setiap investigasi SOC & Pentest dimulai dari DNS: mencari subdomain tersembunyi, memeriksa SPF/TXT anti-phishing, dan melacak server C2!",
        pillCommands: [
          ["nslookup", "Menerjemahkan domain ke IP / cek record A, MX, CNAME, TXT"],
          ["dig +short", "Query DNS cepat & ringkas favorit engineer Linux"],
          ["cat /etc/hosts", "Melihat peta domain lokal prioritas pertama sebelum DNS publik"]
        ],
        tableTitle: "Perbandingan: Domain Langsung vs Akses IP Shared",
        tableHeaders: ["Aspek", "Via Nama Domain", "Via IP Langsung"],
        tableRows: [
          ["Host Header", "Jelas menunjuk situs tujuan", "Kosong / ambigu di CDN"],
          ["Sertifikat TLS", "Valid (Gembok HTTPS)", "Not Secure / Mismatch"],
          ["Cloudflare", "Lolos ke origin server", "Error 1003 Direct IP Access"]
        ],
        primaryViewSite: { kind: "site-dns", cta: "🌐 View Site: Cara Kerja DNS" }
      };
    case 2:
      return {
        warmupStatement: "UDP selalu melakukan 3-Way Handshake sebelum mengirim paket agar 100% bebas kehilangan data.",
        warmupTruth: false,
        warmupWhy: "Salah! TCP yang memakai 3-Way Handshake (SYN, SYN-ACK, ACK). UDP cepat tanpa jabat tangan untuk DNS/streaming.",
        proTip: "Coba buka View Site 'Topologi LAN & Ping' lalu klik 'Putus 1 Kabel' pada Bus, Ring, & Star — bedanya langsung kelihatan nyata!",
        whyMatters: "Paham Port, Firewall, Topologi LAN, MAC, dan Ping membantu kamu membaca peta serangan jaringan dan menutup celah port terbuka di server!",
        pillCommands: [
          ["scan 10.10.2.50", "Memindai port terbuka & status firewall di lab legal"],
          ["ping -c 4", "Mengirim paket ICMP Echo untuk mengecek host hidup & latensi"],
          ["ufw status", "Melihat daftar aturan Firewall ALLOW / DENY aktif"]
        ],
        tableTitle: "Perbandingan Protokol: TCP vs UDP",
        tableHeaders: ["Aspek", "TCP (Andal)", "UDP (Cepat)"],
        tableRows: [
          ["Handshake", "3-Way Handshake wajib", "Connectionless (langsung kirim)"],
          ["Contoh Port", "SSH (22), HTTPS (443)", "DNS (53), Streaming / Gaming"],
          ["Firewall", "Bisa difilter stateful", "Rawan spoofing bila tanpa aturan"]
        ],
        primaryViewSite: { kind: "site-lan", cta: "📡 View Site: Topologi LAN, MAC & Ping" }
      };
    case 3:
    case 4:
      return {
        warmupStatement: "Status kode HTTP 403 berarti permintaan dipahami server tetapi aksesnya ditolak karena tidak berizin.",
        warmupTruth: true,
        warmupWhy: "Benar! 403 Forbidden menolak akses, sementara 404 artinya halaman tidak ditemukan.",
        proTip: "Di View Site 'Cara Kerja HTTP', coba akses GET /admin tanpa Cookie lalu tambahkan Cookie: role=admin untuk melihat bedanya secara langsung!",
        whyMatters: "90% celah Web Security (OWASP, IDOR, Auth Bypass, XSS) terjadi karena salah paham cara kerja HTTP Headers, Cookies, dan Status Codes!",
        pillCommands: [
          ["curl -i URL", "Mengirim HTTP request & menampilkan seluruh Response Headers"],
          ["curl -X POST", "Mengirim data baru ke endpoint API (cth: /login atau /api/users)"],
          ["curl -H Cookie", "Menyertakan header Cookie/Authorization pada request uji"]
        ],
        tableTitle: "Perbandingan: HTTP vs HTTPS vs WebSocket",
        tableHeaders: ["Protokol", "Keamanan", "Pola Komunikasi"],
        tableRows: [
          ["HTTP (80)", "Teks polos (rawan sadap)", "Request -> Response satu arah"],
          ["HTTPS (443)", "Terenkripsi TLS/SSL", "Request -> Response aman"],
          ["WSS", "Terenkripsi TLS", "Full-duplex real-time (terminal/chat)"]
        ],
        primaryViewSite: { kind: "site-http", cta: "🌍 View Site: Cara Kerja HTTP & Headers" }
      };
    case 5:
      return {
        warmupStatement: "Operator `>` menambahkan teks ke akhir file tanpa menghapus isi lama.",
        warmupTruth: false,
        warmupWhy: "Salah! `>` MENIMPA seluruh isi file lama. Gunakan `>>` (dua panah) untuk menambahkan baris baru dengan aman!",
        proTip: "Gunakan tombol panah ATAS/BAWAH di terminal untuk mengulang perintah sebelumnya, dan tombol TAB untuk melengkapi otomatis!",
        whyMatters: "Hampir seluruh server cloud, container Docker, dan perangkat SOC berjalan di Linux — menguasai ls/cd/cat/pwd/grep adalah superpower wajib!",
        pillCommands: [
          ["ls", "Menampilkan daftar isi file & folder di lokasi saat ini"],
          ["cd <dir>", "Pindah masuk ke folder tujuan (cd .. untuk naik 1 tingkat)"],
          ["cat <file>", "Membaca dan menampilkan isi berkas teks ke terminal"],
          ["pwd", "Print Working Directory — 'sedang di folder mana aku sekarang?'"],
          ["grep <pola>", "Mencari kata kunci tertentu di dalam ratusan baris log!"]
        ],
        tableTitle: "Operator Shell Wajib: `>` vs `>>` vs `&&`",
        tableHeaders: ["Operator", "Arti Singkat", "Contoh Nyata"],
        tableRows: [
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
        warmupStatement: "Rust membutuhkan Garbage Collector di latar belakang untuk membersihkan memori.",
        warmupTruth: false,
        warmupWhy: "Salah! Rust memakai sistem Ownership & Borrowing saat kompilasi sehingga 100% bebas Garbage Collector & bebas buffer overflow!",
        proTip: "Buka View Site 'Kripto & Code Runner' -> tab Code Runner untuk langsung menguji skrip Python & Rust dengan tombol hijau Run Code!",
        whyMatters: "Python dipakai untuk skrip otomasi recon & analisis log cepat, sedangkan Rust membangun sistem backend, WASM, & microVM tahan celah memori!",
        pillCommands: [
          ["python3 script.py", "Menjalankan skrip otomasi & parsing log Python"],
          ["cargo test", "Menjalankan seluruh unit test Rust secara otomatis"],
          ["wasm-pack build", "Mengompilasi kode Rust aman menjadi modul WebAssembly (.wasm)"]
        ],
        tableTitle: "Perbandingan: Rust Ownership vs Bahasa GC",
        tableHeaders: ["Aspek", "Rust (Ownership)", "Bahasa dengan GC"],
        tableRows: [
          ["Jeda Latency", "Nol jeda stop-the-world", "Ada siklus pause GC"],
          ["Keamanan Memori", "Dicek compiler sebelum jalan", "Dicek saat runtime"],
          ["Ukuran WASM", "Sangat ramping & cepat", "Sering membawa runtime besar"]
        ],
        primaryViewSite: { kind: "site-crypto", cta: "🐍/🦀 View Site: Mini Code Runner & Kripto" }
      };
    case 16:
      return {
        warmupStatement: "Base64 adalah algoritma enkripsi kriptografi yang aman untuk menyimpan password pengguna.",
        warmupTruth: false,
        warmupWhy: "Salah! Base64 hanyalah encoding yang bisa dibalik tanpa kunci. Password wajib di-hash dengan Argon2id + salt acak!",
        proTip: "Geser slider Shift di View Site 'Kripto & Code Runner' untuk melihat pergeseran alfabet Caesar A–Z secara real-time!",
        whyMatters: "Salah membedakan Encoding, Hashing, dan Enkripsi adalah penyebab utama kebocoran jutaan password database di dunia nyata!",
        pillCommands: [
          ["sha256 <teks>", "Menghitung sidik jari hash SHA-256 satu arah"],
          ["b64encode <teks>", "Mengubah teks menjadi format encoding Base64"],
          ["b64decode <teks>", "Mengembalikan teks Base64 tanpa membutuhkan kunci"]
        ],
        tableTitle: "Perbandingan Wajib: Encoding vs Hashing vs Enkripsi",
        tableHeaders: ["Teknik", "Bisa Dibalik?", "Kegunaan Utama"],
        tableRows: [
          ["Encoding (Base64)", "Ya, tanpa kunci", "Transport data teks aman"],
          ["Hashing (Argon2/SHA)", "Tidak (satu arah)", "Verifikasi integritas & password"],
          ["Enkripsi (AES/TLS)", "Ya, wajib punya kunci", "Kerahasiaan data transit & simpan"]
        ],
        primaryViewSite: { kind: "site-crypto", cta: "🔐 View Site: Kriptografi Visual & Cipher" }
      };
    case 17:
      return {
        warmupStatement: "Tampilan nama pengirim email (Display Name) selalu membuktikan bahwa email itu asli dari bank resmi.",
        warmupTruth: false,
        warmupWhy: "Salah! Display Name mudah dipalsukan. Selalu periksa alamat domain asli, Reply-To header, URL tujuan, & ekstensi lampiran!",
        proTip: "Buka View Site 'Inspektor Phishing' dan klik ketiga lingkaran kuning (1)(2)(3) langsung di atas email untuk melihat red flag-nya!",
        whyMatters: "Lebih dari 80% insiden peretasan perusahaan berawal dari 1 email phishing atau celah aplikasi web OWASP!",
        pillCommands: [
          ["curl -i /api/login", "Menguji respons autentikasi & celah SQLi/Header di lab"],
          ["grep -i failed", "Mencari pola percobaan brute-force pada log autentikasi"]
        ],
        tableTitle: "Perbandingan Serangan Web & Sosial: Phishing vs SQLi",
        tableHeaders: ["Serangan", "Target Utama", "Pertahanan Kunci"],
        tableRows: [
          ["Phishing / BEC", "Manusia (Domain spoof, Macro)", "Cek SPF/DKIM, Reply-To, MFA"],
          ["SQL Injection", "Query database tidak aman", "Parameterized Query (`sqlx`)"],
          ["XSS", "Browser korban via skrip", "Escape HTML & Header CSP"]
        ],
        primaryViewSite: { kind: "site-phishing", cta: "🔍 Investigate: Inspektor Phishing (1)(2)(3)" }
      };
    case 18:
      return {
        warmupStatement: "Foto JPG dari kamera/HP dapat menyimpan koordinat GPS dan model kamera secara otomatis di dalam metadata EXIF.",
        warmupTruth: true,
        warmupWhy: "Benar! Tool forensik seperti `exiftool` dan `pdfinfo` sering membongkar pembuat dokumen maupun lokasi foto bukti!",
        proTip: "Buka View Site 'Lab Forensik EXIF/GPS' untuk menginspeksi ransom-letter.pdf dan bukti-foto.jpg tanpa merusak SHA-256!",
        whyMatters: "Analis Digital Forensics & Incident Response (DFIR) mengandalkan metadata file, hash integritas, dan isolasi container/MicroVM!",
        pillCommands: [
          ["pdfinfo <file.pdf>", "Membaca Author, Creator, & CreationDate dokumen PDF"],
          ["exiftool <foto.jpg>", "Mengekstrak Model Kamera & koordinat GPS dari foto bukti"],
          ["sha256sum <file>", "Memastikan 0 bit berubah (Chain of Custody forensik)"]
        ],
        tableTitle: "Perbandingan Isolasi: Docker Container vs Firecracker MicroVM",
        tableHeaders: ["Aspek", "Docker Container", "Firecracker MicroVM (Rust)"],
        tableRows: [
          ["Kernel OS", "Berbagi kernel host Linux", "Kernel terpisah via KVM"],
          ["Isolasi Keamanan", "Baik (--cap-drop ALL)", "Sangat tinggi (multi-tenant)"],
          ["Waktu Boot", "Milidetik", "~125 milidetik (ringan & aman)"]
        ],
        primaryViewSite: { kind: "site-forensics", cta: "🧪 View Site: Lab Forensik EXIF/PDF + GPS" }
      };
    default:
      return {
        warmupStatement: "Prinsip Learn-by-Building mewajibkan kita langsung mencoba perintah & memahami error nyata di sandbox terisolasi.",
        warmupTruth: true,
        warmupWhy: "Benar! Melihat langsung paket jaringan, log SIEM, dan output terminal jauh lebih melekat daripada sekadar menghafal teori.",
        proTip: "Kamu bisa membuka Echo Mentor di pojok kiri bawah sebagai kolom ke-3 permanen kapan saja kalau butuh bantuan tanpa spoiler!",
        whyMatters: "Menggabungkan pemahaman Red Team (serang etis) dan Blue Team (pertahanan & arsitektur sistem aman) membuatmu siap menghadapi insiden nyata!",
        pillCommands: [
          ["help", "Menampilkan seluruh perintah sandbox Rust WASM yang tersedia"],
          ["scan", "Memindai port & layanan pada topologi lab aktif"],
          ["ls / cat", "Menjelajahi berkas & petunjuk misi di filesystem virtual"]
        ],
        tableTitle: "Perbandingan Peran Tim Siber: Red Team vs Blue Team",
        tableHeaders: ["Aspek", "Red Team (Ofensif)", "Blue Team (Defensif)"],
        tableRows: [
          ["Fokus Utama", "Menemukan & menguji celah legal", "Deteksi SIEM, triase SOC, & patching"],
          ["Alat Andalan", "Scanner, Curl, SiberScan, CTF", "Firewall, SIEM, Threat Hunt, Rust"],
          ["Tujuan Akhir", "Buktikan risiko nyata secara etis", "Memperkuat ketahanan sistem"]
        ],
        primaryViewSite: modNum === 6 ? { kind: "site-lan", cta: "📡 View Site: Topologi LAN & Ping" } : null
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
    .map((t) => {
      const first = state.modules.find((m) => m.tier_num === t);
      return `<button type="button" class="tier-pill ${t === mod.tier_num ? "active" : ""}" data-jump-mod="${first?.id ?? "modul-0"}">T${t}</button>`;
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

  // Per-Task Underscore-Masked Guided Questions ala TryHackMe!
  const guidedQuestionsHtml =
    modGuided.length > 0
      ? `
        <div class="gq-section">
          <div class="gq-divider"><span>JAWAB PERTANYAAN DI BAWAH (TERHUBUNG KE VIEW SITE / TERMINAL)</span></div>
          ${modGuided
            .map((g) => {
              const isSolved = solvedGuided.has(g.id);
              const fb = room.guidedFeedback[g.id];
              const hintShown = Boolean(room.guidedHintsOpen[g.id]);
              return `
                <div class="gq-item ${isSolved ? "solved" : ""}">
                  <div class="gq-prompt">${escapeHtml(g.prompt)}</div>
                  <div class="gq-mask-row">Format jawaban: <code>${escapeHtml(g.answer_mask)}</code> ${isSolved ? "· ✓ BENAR (+25 XP)" : ""}</div>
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
                      ${isSolved ? "✓ BENAR" : "CEK JAWABAN"}
                    </button>
                    <button type="button" class="btn-outline gq-hint-btn" data-gq-hint="${g.id}" title="Petunjuk parameter">💡</button>
                    ${
                      g.linked_site_id
                        ? `<button type="button" class="btn-mini gq-site-btn" data-open-vsite="${g.linked_site_id}">🌐 VIEW SITE</button>`
                        : ""
                    }
                  </form>
                  ${hintShown ? `<div class="gq-hint-box">💡 <strong>Petunjuk:</strong> ${escapeHtml(g.hint)}</div>` : ""}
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
            <span class="quiz-num">SOAL ${qIdx + 1} ${alreadySolved ? "· ✓ BENAR (+25 XP)" : ""}</span>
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
            <span class="mission-xp">${done ? "✓ SELESAI" : `+${f.xp} XP`}</span>
          </div>
          <h4>${escapeHtml(f.title)}</h4>
          <p>${formatRichText(f.description, state.glossary)}</p>
          <div class="flag-mask">Format jawaban: <code>${escapeHtml(f.flag_pattern)}</code></div>
        </div>`;
    })
    .join("");

  const hintsHtml = mod.hints
    .slice(0, hintCount)
    .map(
      (h, idx) => `
        <div class="hint-item">
          <span class="hint-lvl">PETUNJUK #${idx + 1}</span>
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
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-3d-shortcut">⚙ BUKA LAB 3D COLD BOOT (7+3)</button>`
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
      <div class="pill-cmd-head">⌨ TABEL PERINTAH KUNCI (SINTAKS 2-KOLOM)</div>
      ${extra.pillCommands
        .map(
          ([cmd, desc]) => `
          <div class="pill-cmd-row">
            <span class="green-cmd-pill">${escapeHtml(cmd)}</span>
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
      <span class="tf-kicker">⚡ PEMANASAN CEPAT (BENAR / SALAH)</span>
      <p>${escapeHtml(extra.warmupStatement)}</p>
      <div class="tf-btns">
        <button type="button" class="btn-outline ${warmup?.picked === true ? "active-solid" : ""}" data-warmup="true">✓ BENAR</button>
        <button type="button" class="btn-outline ${warmup?.picked === false ? "active-solid" : ""}" data-warmup="false">✕ SALAH</button>
      </div>
      ${
        warmup
          ? `<div class="quiz-fb ${warmup.ok ? "ok" : "err"}">${warmup.ok ? "✓ Tepat! " : "✕ Belum tepat — "}${escapeHtml(extra.warmupWhy)}</div>`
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
        <span><strong>LAB WASM:</strong> ON</span>
        <span class="am-ip">IP Target: <code>${escapeHtml(activeTargetIp)}</code></span>
        <button type="button" class="am-btn" id="btn-copy-ip">${room.copiedIpFlash ? "✓ TERSALIN" : "📋 COPY IP"}</button>
      </div>
      <div class="am-right">
        <button type="button" class="am-btn" id="btn-toggle-split">${splitVisible ? "— SEMBUNYIKAN SPLIT VIEW" : "◧ TAMPILKAN SPLIT VIEW"}</button>
      </div>
    </div>

    <div class="room-header-box">
      <div class="room-header-top">
        <span class="article-kicker">${escapeHtml(mod.tier)}</span>
        <div class="room-header-actions">
          <button type="button" class="btn-mini ${bookmarked ? "saved-pill" : ""}" id="btn-room-bookmark">
            ${bookmarked ? "★ DISIMPAN" : "☆ SIMPAN"}
          </button>
          <button type="button" class="btn-mini mentor-pill" id="btn-open-echo">
            👾 ECHO MENTOR
          </button>
        </div>
      </div>
      <h1 class="article-title">Modul ${mod.number}: <em>${escapeHtml(mod.title)}</em></h1>
      <p class="article-subtitle">${escapeHtml(mod.subtitle)}</p>

      <div class="room-progress-bar">
        <div class="room-progress-meta">
          <span>PROGRES RUANG BELAJAR</span>
          <strong>${roomPct}% (${tasksDoneCount}/4 Task)</strong>
        </div>
        <div class="room-progress-track">
          <div class="room-progress-fill" style="width:${roomPct}%"></div>
        </div>
      </div>
    </div>

    <div class="task-accordion">
      ${renderTaskCard(
        1,
        "Konsep, Analogi, Tabel Perintah & Pemanasan",
        t1Done,
        room.openTask === 1,
        false,
        `<div class="glossary-tip">💡 Kata bergaris bawah putus-putus bisa <strong>diklik</strong> untuk membuka Glosarium!</div>
         <div class="analogy-box">${renderParagraphs(mod.analogy_md, state.glossary)}</div>
         ${pillTableHtml}
         <div class="protip-box"><strong>💡 Pro Tip:</strong> ${escapeHtml(extra.proTip)}</div>
         <div class="why-box">
           <button type="button" class="btn-mini" id="btn-toggle-why">❓ Kenapa Ini Penting di Dunia Nyata? ${whyOpen ? "▾" : "▸"}</button>
           ${whyOpen ? `<p class="why-text">${escapeHtml(extra.whyMatters)}</p>` : ""}
         </div>
         ${cmpTableHtml}
         ${warmupHtml}
         <div class="task-foot">
           <button type="button" class="btn-primary" id="btn-complete-t1">
             ${t1Done ? "✓ SELESAI (TANPA JAWABAN) — LANJUT TASK 2 →" : "✓ TANDAI SELESAI & LANJUT TASK 2 →"}
           </button>
         </div>`
      )}

      ${renderTaskCard(
        2,
        "Praktik Langsung, View Site Interaktif & Pertanyaan Panduan",
        t2Done,
        room.openTask === 2,
        extra.primaryViewSite !== null,
        `<div class="todo-box">
           <strong>Yang Perlu Kamu Lakukan:</strong>
           <ol>
             <li>${extra.primaryViewSite ? `Klik tombol hijau <strong>${escapeHtml(extra.primaryViewSite.cta)}</strong> di bawah untuk membuka situs interaktif di tab panel kanan.` : "Klik minimal 1 perintah eksperimen di bawah atau ketik manual di terminal kanan."}</li>
             <li>Amati paket jaringan, CLI Mirror, &amp; hasil respons secara langsung!</li>
             <li>${modGuided.length > 0 ? "Jawab pertanyaan ber-underscore di bawah langsung berdasarkan temuanmu di panel kanan!" : "Lanjutkan ke Kuis Cek Paham setelah memahami outputnya."}</li>
           </ol>
         </div>
         ${extraLabShortcut}
         <div class="exp-list" style="margin-top:10px;">${expChipsHtml}</div>
         ${guidedQuestionsHtml}
         <div class="task-foot">
           <button type="button" class="btn-outline" data-open-task="3">Lanjut ke Kuis Cek Paham (Task 3) →</button>
         </div>`
      )}

      ${renderTaskCard(
        3,
        `Kuis Cek Paham (${mod.quizzes.filter((q) => solvedQuizzes.has(q.id)).length}/${mod.quizzes.length})`,
        t3Done,
        room.openTask === 3,
        false,
        `<div class="quiz-stack">${quizzesHtml}</div>
         <div class="task-foot">
           <button type="button" class="btn-outline" data-open-task="4">Lanjut ke Misi Flag (Task 4) →</button>
         </div>`
      )}

      ${renderTaskCard(
        4,
        `Misi Praktik & Verifikasi Flag (${mod.flags.filter((f) => solvedFlags.has(f.id)).length}/${mod.flags.length})`,
        t4Done,
        room.openTask === 4,
        true,
        `<div class="todo-box">
           <strong>Langkah Menyelesaikan Misi Flag:</strong>
           <ol>
             <li>Jalankan investigasi di panel kanan (Terminal WASM / View Site / Lab 3D) sampai menemukan kode <code>FLAG{...}</code>.</li>
             <li>Salin kode flag persis sesuai format underscore kotak di bawah lalu tekan <strong>KIRIM FLAG</strong>.</li>
             <li>Buntu? Buka Progressive Hints bertahap atau klik <strong>TANYA ECHO MENTOR</strong>!</li>
           </ol>
         </div>
         <div class="mission-stack">${missionsHtml}</div>
         <form class="flag-form" id="flag-form">
           <input type="text" id="flag-input" placeholder="${escapeAttr(mod.flags[0]?.flag_pattern ?? "FLAG{...}")}" autocomplete="off" />
           <button type="submit" class="btn-primary">KIRIM FLAG</button>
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
                   ? `<button type="button" class="btn-hint" id="btn-next-hint">BUKA PETUNJUK #${hintCount + 1}</button>`
                   : `<span class="hints-done">Semua petunjuk terbuka</span>`
               }
               <button type="button" class="btn-mini" id="btn-hint-echo">👾 TANYA ECHO</button>
             </div>
           </div>
           ${hintsHtml}
         </div>`
      )}
    </div>

    <div class="mod-pager">
      ${prevMod ? `<button type="button" class="btn-outline" data-jump-mod="${prevMod.id}">&larr; Modul ${prevMod.number}</button>` : `<span></span>`}
      ${nextMod ? `<button type="button" class="btn-primary" data-jump-mod="${nextMod.id}">Lanjut Modul ${nextMod.number} &rarr;</button>` : `<button type="button" class="btn-primary" id="btn-finish-dash">Kembali ke Dashboard &rarr;</button>`}
    </div>

    <footer class="legal-footer">
      <strong>Legal &amp; Sandbox:</strong> Seluruh simulasi SiberPress v4.0 berjalan 100% lokal di browser via Rust WASM (0 byte dikirim keluar, 0 limit jam, 0 paywall).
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
        ${hasInteractiveSite ? `<span class="task-site-icon" title="Task ini memiliki Situs Interaktif / Lab">🌐</span>` : ""}
        <span class="task-chevron">${isOpen ? "▾" : "▸"}</span>
      </button>
      ${isOpen ? `<div class="task-body">${bodyHtml}</div>` : ""}
    </div>`;
}

function renderParagraphs(md: string, glossary: GlossaryEntry[]): string {
  return md
    .split("\n")
    .filter((l) => l.trim().length > 0)
    .map((l) => `<p>${formatRichText(l, glossary)}</p>`)
    .join("");
}

function formatRichText(raw: string, glossary: GlossaryEntry[]): string {
  const codeTokens: string[] = [];
  let text = escapeHtml(raw).replace(/`([^`]+)`/g, (_m, inner: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${inner}</code>`);
    return `@@CODE${idx}@@`;
  });

  text = text
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");

  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
  const parts = text.split(/(<[^>]+>|@@CODE\d+@@)/g);
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    if (!seg || seg.startsWith("<") || seg.startsWith("@@CODE")) continue;
    let linked = seg;
    for (const g of sorted) {
      const escapedTerm = g.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b(${escapedTerm})\\b`, "i");
      if (re.test(linked)) {
        linked = linked.replace(
          re,
          `<button type="button" class="glossary-term" data-term="${escapeAttr(g.term)}">$1</button>`
        );
        break;
      }
    }
    parts[i] = linked;
  }

  let finalHtml = parts.join("");
  codeTokens.forEach((tok, idx) => {
    finalHtml = finalHtml.replace(`@@CODE${idx}@@`, tok);
  });
  return finalHtml;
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
