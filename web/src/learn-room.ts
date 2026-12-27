import type { GlossaryEntry, MentorResponse, UiStateSnapshot } from "./types";

export interface LearnRoomState {
  openTask: 1 | 2 | 3 | 4;
  mentorOpen: boolean;
  mentorReply: MentorResponse | null;
  hintLevelByModule: Record<string, number>;
  quizFeedback: Record<string, { ok: boolean; text: string }>;
  warmupAnswerByModule: Record<string, { picked: boolean; ok: boolean }>;
  flagFeedback: { ok: boolean; text: string } | null;
}

export interface LearnRoomHandlers {
  onBackToDashboard: () => void;
  onSelectModule: (moduleId: string) => void;
  onToggleBookmark: (moduleId: string) => void;
  onMarkTask1Done: (moduleId: string) => void;
  onRunExperiment: (moduleId: string, cmd: string) => void;
  onAnswerQuiz: (quizId: string, optIndex: number) => void;
  onSubmitFlag: (flag: string) => void;
  onAskMentor: (moduleId: string) => void;
  onOpenLab3D: (scenarioId?: string) => void;
  onOpenOsintMiniApp: () => void;
  onOpenAiSandbox: () => void;
  onOpenBuilder: () => void;
  onOpenGlossaryTerm: (entry: GlossaryEntry, anchorEl: HTMLElement) => void;
  onUiRefresh: () => void;
}

interface ModulePedagogyExtra {
  warmupStatement: string;
  warmupTruth: boolean;
  warmupWhy: string;
  tableTitle: string;
  tableHeaders: [string, string, string];
  tableRows: [string, string, string][];
}

function getModulePedagogy(modNum: number): ModulePedagogyExtra {
  switch (modNum) {
    case 0:
      return {
        warmupStatement:
          "Data di RAM akan tetap tersimpan permanen meskipun listrik laptop diputus total.",
        warmupTruth: false,
        warmupWhy:
          "Salah! RAM bersifat volatile (sementara seperti meja kerja), sedangkan SSD/NVMe menyimpan data permanen."
      ,
        tableTitle: "Perbandingan Cepat: Stack vs Heap",
        tableHeaders: ["Aspek", "Stack", "Heap"],
        tableRows: [
          ["Kecepatan", "Sangat cepat (LIFO)", "Lebih fleksibel, perlu alokasi"],
          ["Ukuran Data", "Tetap saat kompilasi", "Dinamis (Vec, String)"],
          ["Peran di Rust", "Otomatis bersih saat keluar scope", "Dijaga aturan Ownership"]
        ]
      };
    case 1:
      return {
        warmupStatement:
          "DNS berfungsi menerjemahkan nama domain ramah manusia menjadi alamat IP angka.",
        warmupTruth: true,
        warmupWhy:
          "Benar! Tanpa DNS, kita harus menghafal angka IP seperti 104.18.x.x setiap kali membuka situs.",
        tableTitle: "Perbandingan: Domain Langsung vs Akses IP Shared",
        tableHeaders: ["Aspek", "Via Nama Domain", "Via IP Langsung"],
        tableRows: [
          ["Host Header", "Jelas menunjuk situs tujuan", "Kosong / ambigu di CDN"],
          ["Sertifikat TLS", "Valid (Gembok HTTPS)", "Not Secure / Mismatch"],
          ["Cloudflare", "Lolos ke origin server", "Error 1003 Direct IP Access"]
        ]
      };
    case 2:
      return {
        warmupStatement:
          "UDP selalu melakukan 3-Way Handshake sebelum mengirim paket agar 100% bebas kehilangan data.",
        warmupTruth: false,
        warmupWhy:
          "Salah! TCP yang memakai 3-Way Handshake (SYN, SYN-ACK, ACK). UDP cepat tanpa jabat tangan untuk DNS/video call.",
        tableTitle: "Perbandingan Protokol: TCP vs UDP",
        tableHeaders: ["Aspek", "TCP (Andal)", "UDP (Cepat)"],
        tableRows: [
          ["Handshake", "3-Way Handshake wajib", "Connectionless (langsung kirim)"],
          ["Contoh Port", "SSH (22), HTTPS (443)", "DNS (53), Streaming / Gaming"],
          ["Firewall", "Bisa difilter stateful", "Rawan spoofing bila tanpa aturan"]
        ]
      };
    case 3:
      return {
        warmupStatement:
          "Status kode HTTP 403 berarti permintaan dipahami server tetapi aksesnya ditolak karena tidak berizin.",
        warmupTruth: true,
        warmupWhy:
          "Benar! 403 Forbidden menolak akses, sementara 404 artinya sumber daya tidak ditemukan.",
        tableTitle: "Perbandingan: HTTP vs HTTPS vs WebSocket",
        tableHeaders: ["Protokol", "Keamanan", "Pola Komunikasi"],
        tableRows: [
          ["HTTP (80)", "Teks polos (rawan sadap)", "Request -> Response satu arah"],
          ["HTTPS (443)", "Terenkripsi TLS/SSL", "Request -> Response aman"],
          ["WSS", "Terenkripsi TLS", "Full-duplex real-time (terminal/chat)"]
        ]
      };
    case 12:
    case 13:
    case 14:
      return {
        warmupStatement:
          "Rust membutuhkan Garbage Collector berjalan di latar belakang untuk membersihkan memori yang tidak terpakai.",
        warmupTruth: false,
        warmupWhy:
          "Salah! Rust menggunakan sistem Ownership & Borrowing saat kompilasi sehingga bebas Garbage Collector sekaligus memory-safe.",
        tableTitle: "Perbandingan: Rust Ownership vs Bahasa GC",
        tableHeaders: ["Aspek", "Rust (Ownership)", "Bahasa dengan GC"],
        tableRows: [
          ["Jeda Latency", "Nol jeda stop-the-world", "Ada siklus pause GC"],
          ["Keamanan Memori", "Dicek compiler sebelum jalan", "Dicek saat runtime"],
          ["Ukuran WASM", "Sangat ramping & cepat", "Sering membawa runtime besar"]
        ]
      };
    case 16:
    case 17:
      return {
        warmupStatement:
          "Base64 adalah algoritma enkripsi kriptografi yang aman untuk menyimpan password pengguna.",
        warmupTruth: false,
        warmupWhy:
          "Salah! Base64 hanyalah encoding yang bisa dibalik siapa saja tanpa kunci. Password wajib di-hash dengan Argon2/bcrypt.",
        tableTitle: "Perbandingan Wajib: Encoding vs Hashing vs Enkripsi",
        tableHeaders: ["Teknik", "Bisa Dibalik?", "Kegunaan Utama"],
        tableRows: [
          ["Encoding (Base64)", "Ya, tanpa kunci", "Transport data teks aman"],
          ["Hashing (Argon2/SHA)", "Tidak (satu arah)", "Verifikasi integritas & password"],
          ["Enkripsi (AES/TLS)", "Ya, wajib punya kunci", "Kerahasiaan data transit & simpan"]
        ]
      };
    case 18:
    case 19:
    case 20:
      return {
        warmupStatement:
          "Dalam arsitektur Agentic AI, Guardrail & Inspector Trace membantu mencegah Prompt Injection memanggil tool berbahaya.",
        warmupTruth: true,
        warmupWhy:
          "Benar! Memeriksa setiap delegasi Sub-Agent dan parameter tool JSON mencegah kebocoran rahasia maupun aksi liar.",
        tableTitle: "Perbandingan Isolasi: Docker Container vs Firecracker MicroVM",
        tableHeaders: ["Aspek", "Docker Container", "Firecracker MicroVM (Rust)"],
        tableRows: [
          ["Kernel OS", "Berbagi kernel host Linux", "Kernel terpisah via KVM"],
          ["Isolasi Keamanan", "Baik (--cap-drop ALL)", "Sangat tinggi (multi-tenant)"],
          ["Waktu Boot", "Milidetik", "~125 milidetik (ringan & aman)"]
        ]
      };
    default:
      return {
        warmupStatement:
          "Prinsip Learn-by-Building mewajibkan kita langsung mencoba perintah & memahami error nyata di sandbox terisolasi.",
        warmupTruth: true,
        warmupWhy:
          "Benar! Melihat langsung paket jaringan, log SIEM, dan output terminal jauh lebih melekat daripada sekadar menghafal teori.",
        tableTitle: "Perbandingan Peran Tim Siber: Red Team vs Blue Team",
        tableHeaders: ["Aspek", "Red Team (Ofensif)", "Blue Team (Defensif)"],
        tableRows: [
          ["Fokus Utama", "Menemukan & menguji celah legal", "Deteksi SIEM, triase SOC, & patching"],
          ["Alat Andalan", "Scanner, Curl, SiberScan, CTF", "Firewall, SIEM, Threat Hunt, Rust"],
          ["Tujuan Akhir", "Buktikan risiko nyata secara etis", "Memperkuat ketahanan sistem"]
        ]
      };
  }
}

export function renderLearnRoomPane(
  pane: HTMLElement,
  state: UiStateSnapshot,
  activeModuleId: string,
  room: LearnRoomState,
  handlers: LearnRoomHandlers
): void {
  const mod = state.modules.find((m) => m.id === activeModuleId) ?? state.modules[0];
  if (!mod) return;

  const solvedFlags = new Set(state.progress.solved_flags);
  const solvedQuizzes = new Set(state.progress.solved_quizzes);
  const completedTasks = new Set(state.progress.completed_tasks);
  const bookmarked = state.progress.bookmarked_modules.includes(mod.id);
  const hintCount = room.hintLevelByModule[mod.id] ?? 0;
  const extra = getModulePedagogy(mod.number);
  const warmup = room.warmupAnswerByModule[mod.id];

  const t1Done = completedTasks.has(`${mod.id}:t1`);
  const t2Done = completedTasks.has(`${mod.id}:t2`);
  const t3Done = mod.quizzes.length > 0 && mod.quizzes.every((q) => solvedQuizzes.has(q.id));
  const t4Done = mod.flags.length > 0 && mod.flags.every((f) => solvedFlags.has(f.id));
  const tasksDoneCount = [t1Done, t2Done, t3Done, t4Done].filter(Boolean).length;
  const roomPct = Math.round((tasksDoneCount / 4) * 100);

  const modIdx = state.modules.findIndex((m) => m.id === mod.id);
  const prevMod = modIdx > 0 ? state.modules[modIdx - 1] : null;
  const nextMod = modIdx < state.modules.length - 1 ? state.modules[modIdx + 1] : null;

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

  const mentorPanelHtml = room.mentorOpen
    ? `
      <div class="mentor-drawer">
        <div class="mentor-head">
          <strong>🤖 Mentor Kontekstual SiberPress (Offline Rust WASM)</strong>
          <button type="button" class="btn-mini" id="btn-close-mentor">TUTUP</button>
        </div>
        ${
          room.mentorReply
            ? `<div class="mentor-msg">
                 <div class="mentor-msg-title">${escapeHtml(room.mentorReply.title)}</div>
                 <p>${formatRichText(room.mentorReply.advice, state.glossary)}</p>
                 ${
                   room.mentorReply.suggested_command
                     ? `<button type="button" class="exp-chip mentor-cmd" data-run-cmd="${escapeAttr(room.mentorReply.suggested_command)}">
                          <span class="exp-play">▶</span>
                          <code>${escapeHtml(room.mentorReply.suggested_command)}</code>
                        </button>`
                     : ""
                 }
               </div>`
            : `<p class="mentor-empty">Klik tombol di bawah untuk menganalisis progres modul ini &amp; error terakhir di terminalmu!</p>`
        }
        <button type="button" class="btn-outline accent-cobalt" id="btn-refresh-mentor">
          ANALISIS PERINTAH TERAKHIR &amp; BERI BIMBINGAN
        </button>
      </div>`
    : "";

  const shortcutBtns: string[] = [];
  if (mod.number === 0 || mod.number === 11) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-3d-shortcut">⚙ BUKA LAB 3D COLD BOOT</button>`
    );
  }
  if (mod.number === 1 || mod.number === 6 || mod.number === 16) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-osint-shortcut">🔎 BUKA SIBERSCAN / CVE MINI-APP</button>`
    );
  }
  if (mod.number === 19 || mod.number === 20) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-ai-shortcut">🤖 BUKA AI AGENT + INSPECTOR</button>`
    );
  }
  if (mod.number === 19) {
    shortcutBtns.push(
      `<button type="button" class="btn-outline shortcut-btn" id="btn-open-builder-shortcut">🛠 BUKA CUSTOM LAB BUILDER</button>`
    );
  }
  const extraLabShortcut =
    shortcutBtns.length > 0 ? `<div class="shortcut-row">${shortcutBtns.join("")}</div>` : "";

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

    <div class="room-header-box">
      <div class="room-header-top">
        <span class="article-kicker">${escapeHtml(mod.tier)}</span>
        <div class="room-header-actions">
          <button type="button" class="btn-mini ${bookmarked ? "saved-pill" : ""}" id="btn-room-bookmark">
            ${bookmarked ? "★ DISIMPAN" : "☆ SIMPAN"}
          </button>
          <button type="button" class="btn-mini mentor-pill" id="btn-toggle-mentor">
            🤖 MENTOR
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

    ${mentorPanelHtml}

    <div class="task-accordion">
      ${renderTaskCard(
        1,
        "Konsep, Analogi & Tabel Perbandingan",
        t1Done,
        room.openTask === 1,
        `<div class="glossary-tip">💡 Kata bergaris bawah putus-putus bisa <strong>diklik</strong> untuk membuka Glosarium!</div>
         <div class="analogy-box">${renderParagraphs(mod.analogy_md, state.glossary)}</div>
         ${cmpTableHtml}
         ${warmupHtml}
         <div class="task-foot">
           <button type="button" class="btn-primary" id="btn-complete-t1">
             ${t1Done ? "✓ SUDAH PAHAM — LANJUT TASK 2 →" : "✓ SAYA PAHAM — LANJUT TASK 2 →"}
           </button>
         </div>`
      )}

      ${renderTaskCard(
        2,
        "Eksperimen Langsung di Terminal / Mini-App / Lab 3D",
        t2Done,
        room.openTask === 2,
        `<div class="todo-box">
           <strong>Yang Perlu Kamu Lakukan:</strong>
           <ol>
             <li>Klik minimal 1 perintah eksperimen di bawah (atau ketik langsung di terminal kanan).</li>
             <li>Amati warna animasi paket di peta 2D (Hijau lolos, Merah diblokir firewall, Kuning IDS).</li>
             <li>Jika ada tombol Mini-App / Lab 3D di bawah, coba eksplorasi juga untuk bonus pemahaman!</li>
           </ol>
         </div>
         <div class="exp-list">${expChipsHtml}</div>
         ${extraLabShortcut}
         <div class="task-foot">
           <button type="button" class="btn-outline" data-open-task="3">Lanjut ke Kuis Cek Paham (Task 3) →</button>
         </div>`
      )}

      ${renderTaskCard(
        3,
        `Kuis Cek Paham (${mod.quizzes.filter((q) => solvedQuizzes.has(q.id)).length}/${mod.quizzes.length})`,
        t3Done,
        room.openTask === 3,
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
        `<div class="todo-box">
           <strong>Langkah Menyelesaikan Misi Flag:</strong>
           <ol>
             <li>Jalankan investigasi di panel kanan (Terminal WASM / Lab 3D / Mini-App) sampai menemukan kode <code>FLAG{...}</code>.</li>
             <li>Salin kode flag persis sesuai format kotak di bawah lalu tekan <strong>KIRIM FLAG</strong>.</li>
             <li>Buntu? Buka Progressive Hints bertahap atau klik <strong>TANYA MENTOR</strong>!</li>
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
               <button type="button" class="btn-mini" id="btn-hint-mentor">TANYA MENTOR</button>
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
      <strong>Legal &amp; Sandbox:</strong> Seluruh simulasi SiberPress v3.0 berjalan 100% lokal di browser via Rust WASM (0 byte dikirim keluar, 0 limit jam, 0 paywall).
    </footer>
  `;

  pane.querySelector("#btn-back-dash")?.addEventListener("click", handlers.onBackToDashboard);
  pane.querySelector("#btn-finish-dash")?.addEventListener("click", handlers.onBackToDashboard);
  pane.querySelector("#btn-room-bookmark")?.addEventListener("click", () => handlers.onToggleBookmark(mod.id));

  pane.querySelector("#btn-toggle-mentor")?.addEventListener("click", () => {
    room.mentorOpen = !room.mentorOpen;
    if (room.mentorOpen) {
      handlers.onAskMentor(mod.id);
    } else {
      handlers.onUiRefresh();
    }
  });
  pane.querySelector("#btn-close-mentor")?.addEventListener("click", () => {
    room.mentorOpen = false;
    handlers.onUiRefresh();
  });
  pane.querySelector("#btn-refresh-mentor")?.addEventListener("click", () => handlers.onAskMentor(mod.id));
  pane.querySelector("#btn-hint-mentor")?.addEventListener("click", () => {
    room.mentorOpen = true;
    handlers.onAskMentor(mod.id);
  });

  pane.querySelector("#btn-open-3d-shortcut")?.addEventListener("click", () => handlers.onOpenLab3D("pc-desktop"));
  pane.querySelector("#btn-open-osint-shortcut")?.addEventListener("click", handlers.onOpenOsintMiniApp);
  pane.querySelector("#btn-open-ai-shortcut")?.addEventListener("click", handlers.onOpenAiSandbox);
  pane.querySelector("#btn-open-builder-shortcut")?.addEventListener("click", handlers.onOpenBuilder);

  pane.querySelectorAll<HTMLButtonElement>("[data-warmup]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = btn.dataset.warmup === "true";
      room.warmupAnswerByModule[mod.id] = { picked, ok: picked === extra.warmupTruth };
      handlers.onUiRefresh();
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
  bodyHtml: string
): string {
  return `
    <div class="task-card ${isOpen ? "open" : ""} ${done ? "done" : ""}">
      <button type="button" class="task-header" data-open-task="${num}">
        <span class="task-check">${done ? "✓" : num}</span>
        <span class="task-title"><strong>Task ${num}</strong> · ${escapeHtml(title)}</span>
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
