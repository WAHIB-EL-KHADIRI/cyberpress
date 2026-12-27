import type { GlossaryEntry, MentorResponse, UiStateSnapshot } from "./types";

export interface LearnRoomState {
  openTask: 1 | 2 | 3 | 4;
  mentorOpen: boolean;
  mentorReply: MentorResponse | null;
  hintLevelByModule: Record<string, number>;
  quizFeedback: Record<string, { ok: boolean; text: string }>;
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
  onOpenBuilder: () => void;
  onOpenGlossaryTerm: (entry: GlossaryEntry, anchorEl: HTMLElement) => void;
  onUiRefresh: () => void;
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

  const extraLabShortcut =
    mod.number === 0 || mod.number === 11
      ? `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-3d-shortcut">⚙ BUKA LAB 3D COLD BOOT SEKARANG</button>`
      : mod.number === 19
        ? `<button type="button" class="btn-outline accent-cobalt shortcut-btn" id="btn-open-builder-shortcut">🛠 BUKA CUSTOM LAB BUILDER</button>`
        : "";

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
        "Konsep & Analogi Nyata",
        t1Done,
        room.openTask === 1,
        `<div class="glossary-tip">💡 Kata bergaris bawah putus-putus bisa <strong>diklik</strong> untuk membuka Glosarium!</div>
         <div class="analogy-box">${renderParagraphs(mod.analogy_md, state.glossary)}</div>
         <div class="task-foot">
           <button type="button" class="btn-primary" id="btn-complete-t1">
             ${t1Done ? "✓ SUDAH PAHAM — LANJUT TASK 2 →" : "✓ SAYA PAHAM — LANJUT TASK 2 →"}
           </button>
         </div>`
      )}

      ${renderTaskCard(
        2,
        "Eksperimen Langsung di Terminal / Lab 3D",
        t2Done,
        room.openTask === 2,
        `<p class="task-intro">Klik salah satu perintah di bawah untuk langsung menjalankannya di terminal Rust WASM, atau ketik manual sambil melihat animasi paket!</p>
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
        `<div class="mission-stack">${missionsHtml}</div>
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
      <strong>Legal &amp; Sandbox:</strong> Seluruh simulasi SiberPress v2.0 berjalan 100% lokal di browser via Rust WASM (0 byte dikirim keluar, 0 limit jam, 0 paywall).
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
  pane.querySelector("#btn-open-builder-shortcut")?.addEventListener("click", handlers.onOpenBuilder);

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

  // Inline clickable glossary terms!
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
  // First format inline code & markdown bold/italic safely
  const codeTokens: string[] = [];
  let text = escapeHtml(raw).replace(/`([^`]+)`/g, (_m, inner: string) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${inner}</code>`);
    return `@@CODE${idx}@@`;
  });

  text = text
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Auto-link glossary terms cleanly without touching HTML tags or code tokens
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
        break; // At most 1 glossary highlight per text fragment to keep editorial readability super clean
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
