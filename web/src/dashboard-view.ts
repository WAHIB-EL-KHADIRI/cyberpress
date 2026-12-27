import { sfx } from "./sfx";
import { getRankTitle } from "./skill-tree";
import type { LearningModule, SimpleFeedback, UiStateSnapshot } from "./types";

export interface DashboardHandlers {
  onOpenModule: (moduleId: string) => void;
  onOpenLab3D: (scenarioId?: string) => void;
  onOpenProfile: () => void;
  onToggleBookmark: (moduleId: string) => void;
  onCompleteRecap: (tierNum: number, scorePct: number) => SimpleFeedback;
}

export interface DashboardUiState {
  mode: "winding" | "classic" | "saved";
  search: string;
  tierFilter: number;
  teamFilter: string;
  statusFilter: "all" | "todo" | "done";
  sortBy: "number" | "title" | "remaining";
  recapOpenTier: number | null;
  recapAnswers: Record<string, number>;
  recapResultMsg: string | null;
}

export function computeStreakDays(activityDates: Record<string, number>): number {
  const keys = Object.keys(activityDates).filter((k) => (activityDates[k] ?? 0) > 0);
  if (keys.length === 0) return 0;
  const set = new Set(keys);
  const d = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const iso = toLocalIsoDate(d);
    if (set.has(iso)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function toLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function renderDashboardView(
  container: HTMLElement,
  state: UiStateSnapshot,
  activeModuleId: string,
  ui: DashboardUiState,
  handlers: DashboardHandlers,
  onUiChange: () => void
): void {
  const solvedFlags = new Set(state.progress.solved_flags);
  const solvedQuizzes = new Set(state.progress.solved_quizzes);
  const bookmarks = new Set(state.progress.bookmarked_modules);
  const totalFlags = state.modules.reduce((acc, m) => acc + m.flags.length, 0);
  const completedMods = state.modules.filter((m) =>
    m.flags.every((f) => solvedFlags.has(f.id))
  );
  const pct = totalFlags > 0 ? Math.min(100, Math.round((solvedFlags.size / totalFlags) * 100)) : 0;
  const streak = computeStreakDays(state.progress.activity_dates);
  const level = Math.floor(state.progress.xp / 200) + 1;
  const rank = getRankTitle(state.progress.xp);

  const nextModule =
    state.modules.find((m) => m.id === activeModuleId) ??
    state.modules.find((m) => !m.flags.every((f) => solvedFlags.has(f.id))) ??
    state.modules[0];

  const hwSolved = ["flag-3d-pc", "flag-3d-net", "flag-3d-rack", "flag-3d-forensics"].filter((id) =>
    solvedFlags.has(id)
  ).length;
  const unlockedBadges = state.badges.filter((b) => b.unlocked).length;
  const weeklyDoneCount = [
    solvedQuizzes.size >= 3,
    solvedFlags.size >= 2,
    hwSolved >= 1
  ].filter(Boolean).length;

  let mainContentHtml = "";
  if (ui.mode === "winding") {
    mainContentHtml = renderWindingPath(state.modules, solvedFlags, nextModule.id);
  } else if (ui.mode === "saved") {
    const savedMods = state.modules.filter((m) => bookmarks.has(m.id));
    mainContentHtml =
      savedMods.length === 0
        ? `<div class="dash-empty">
             <h4>Belum ada modul yang disimpan</h4>
             <p>Klik ikon bintang (☆) di modul mana pun pada <strong>Katalog 6-Filter</strong> atau di dalam <strong>Ruang Belajar</strong> untuk menyimpan modul favoritmu.</p>
           </div>`
        : `<div class="classic-grid">${savedMods
            .map((m) => renderModuleCard(m, solvedFlags, solvedQuizzes, bookmarks))
            .join("")}</div>`;
  } else {
    const q = ui.search.trim().toLowerCase();
    let filtered = state.modules.filter((m) => {
      if (ui.tierFilter > 0 && m.tier_num !== ui.tierFilter) return false;
      if (ui.teamFilter !== "ALL") {
        const tagBlob = `${m.mode_tags.join(" ")} ${m.title} ${m.subtitle}`.toLowerCase();
        if (!tagBlob.includes(ui.teamFilter.toLowerCase())) return false;
      }
      const done = m.flags.every((f) => solvedFlags.has(f.id));
      if (ui.statusFilter === "done" && !done) return false;
      if (ui.statusFilter === "todo" && done) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.mode_tags.some((t) => t.toLowerCase().includes(q)) ||
        `modul ${m.number}`.includes(q)
      );
    });

    if (ui.sortBy === "title") {
      filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    } else if (ui.sortBy === "remaining") {
      filtered = [...filtered].sort((a, b) => {
        const remA = a.flags.filter((f) => !solvedFlags.has(f.id)).length;
        const remB = b.flags.filter((f) => !solvedFlags.has(f.id)).length;
        return remB - remA;
      });
    } else {
      filtered = [...filtered].sort((a, b) => a.number - b.number);
    }

    mainContentHtml = `
      <div class="classic-filters v4-facets">
        <input type="search" id="dash-search" placeholder="Cari modul, protokol, 3D, DNS, HTTP, Rust..." value="${escapeAttr(ui.search)}" />
        <select id="dash-tier-filter">
          <option value="0" ${ui.tierFilter === 0 ? "selected" : ""}>Semua Tingkat (1-6)</option>
          <option value="1" ${ui.tierFilter === 1 ? "selected" : ""}>Tingkat 1 · Fondasi &amp; Web</option>
          <option value="2" ${ui.tierFilter === 2 ? "selected" : ""}>Tingkat 2 · Linux, Git &amp; Python</option>
          <option value="3" ${ui.tierFilter === 3 ? "selected" : ""}>Tingkat 3 · Frontend &amp; 3D</option>
          <option value="4" ${ui.tierFilter === 4 ? "selected" : ""}>Tingkat 4 · Rust, WASM &amp; SQL</option>
          <option value="5" ${ui.tierFilter === 5 ? "selected" : ""}>Tingkat 5 · Cybersecurity</option>
          <option value="6" ${ui.tierFilter === 6 ? "selected" : ""}>Tingkat 6 · Builder &amp; Produksi</option>
        </select>
        <select id="dash-team-filter">
          <option value="ALL" ${ui.teamFilter === "ALL" ? "selected" : ""}>Semua Fokus / Tim</option>
          <option value="blue" ${ui.teamFilter === "blue" ? "selected" : ""}>Blue Team / Defense</option>
          <option value="red" ${ui.teamFilter === "red" ? "selected" : ""}>Red Team / Pentest</option>
          <option value="rust" ${ui.teamFilter === "rust" ? "selected" : ""}>Rust &amp; WASM</option>
          <option value="3d" ${ui.teamFilter === "3d" ? "selected" : ""}>Lab 3D / Hardware</option>
        </select>
        <select id="dash-status-filter">
          <option value="all" ${ui.statusFilter === "all" ? "selected" : ""}>Semua Status</option>
          <option value="todo" ${ui.statusFilter === "todo" ? "selected" : ""}>Belum Tuntas</option>
          <option value="done" ${ui.statusFilter === "done" ? "selected" : ""}>Sudah Tuntas</option>
        </select>
        <select id="dash-sort-filter">
          <option value="number" ${ui.sortBy === "number" ? "selected" : ""}>Urut: Modul 0-20</option>
          <option value="remaining" ${ui.sortBy === "remaining" ? "selected" : ""}>Urut: Prioritas Belum Tuntas</option>
          <option value="title" ${ui.sortBy === "title" ? "selected" : ""}>Urut: Alfabetis A-Z</option>
        </select>
        <button type="button" class="btn-outline" id="dash-clear-filters">RESET (${filtered.length})</button>
      </div>
      <div class="classic-grid">
        ${
          filtered.length > 0
            ? filtered.map((m) => renderModuleCard(m, solvedFlags, solvedQuizzes, bookmarks)).join("")
            : `<div class="dash-empty"><p>Tidak ada modul yang cocok dengan filter pencarianmu.</p></div>`
        }
      </div>`;
  }

  // Mini 28-day heatmap for sidebar
  const miniCells: string[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 27);
  for (let i = 0; i < 28; i++) {
    const iso = toLocalIsoDate(cursor);
    const count = state.progress.activity_dates[iso] ?? 0;
    const lvl = count === 0 ? 0 : count < 2 ? 1 : count < 5 ? 2 : 3;
    miniCells.push(`<span class="hm-cell lvl-${lvl}" title="${iso}: ${count} aktivitas"></span>`);
    cursor.setDate(cursor.getDate() + 1);
  }

  const recapModalHtml = ui.recapOpenTier !== null ? renderRecapModal(state, ui) : "";

  container.innerHTML = `
    <div class="dash-shell">
      <div class="dash-main">
        <section class="dash-hero">
          <div class="dash-hero-copy">
            <span class="tier-kicker">SIBERPRESS v4.0 · ULTIMATE ACADEMY · 100% GRATIS · 0 PAYWALL</span>
            <h1>Halo, <em>${escapeHtml(state.progress.learner_name)}</em>! Siap lanjut petualanganmu?</h1>
            <p>Semua 21 Modul, <strong>Lab 3D Cold Boot (7+3 Multi-Bagian)</strong>, <strong>6 Situs Interaktif View Site</strong>, <strong>Echo AI Mentor 3-Kolom</strong>, &amp; Simulator SOC terbuka bebas tanpa limit jam!</p>
            <div class="dash-hero-actions">
              <button type="button" class="btn-primary" id="hero-continue">
                ▶ LANJUT MODUL ${nextModule.number}: ${escapeHtml(nextModule.title)}
              </button>
              <button type="button" class="btn-outline accent-cobalt" id="hero-coldboot">
                ⚙ LAB 3D COLD BOOT (7+3)
              </button>
              <button type="button" class="btn-outline" id="hero-recap">
                ⚡ REWIND RECAP 5 MENIT
              </button>
            </div>
          </div>
          <div class="dash-hero-ring">
            <div class="progress-ring" style="--pct:${pct}">
              <div class="progress-ring-inner">
                <strong>${pct}%</strong>
                <span>SELESAI</span>
              </div>
            </div>
            <small>${completedMods.length}/21 Modul · ${solvedFlags.size} Flag</small>
          </div>
        </section>

        <section class="dash-workspace">
          <div class="dash-ws-header">
            <div class="dash-ws-tabs">
              <button type="button" class="ws-tab ${ui.mode === "winding" ? "active" : ""}" data-wsmode="winding">
                PETA JALUR (WINDING PATH)
              </button>
              <button type="button" class="ws-tab ${ui.mode === "classic" ? "active" : ""}" data-wsmode="classic">
                KATALOG 6-FILTER (21 MODUL)
              </button>
              <button type="button" class="ws-tab ${ui.mode === "saved" ? "active" : ""}" data-wsmode="saved">
                DISIMPAN (${bookmarks.size})
              </button>
            </div>
            <span class="ws-hint">Semua 21 modul terbuka bebas · Klik node mana saja</span>
          </div>

          <div class="dash-ws-body">${mainContentHtml}</div>
        </section>
      </div>

      <aside class="dash-side">
        <div class="side-card">
          <div class="side-card-head">
            <span>STATISTIK &amp; STREAK FREEZE</span>
            <div style="display:flex;gap:4px;align-items:center;">
              <span class="freeze-chip" title="Penyelamat streak jika absen 1 hari">❄ ${state.progress.streak_freezes} FREEZE</span>
              <span class="streak-chip">🔥 ${streak} HARI</span>
            </div>
          </div>
          <div class="side-rank-row">
            <div>
              <strong class="side-rank-title">${escapeHtml(rank)}</strong>
              <small>Level ${level} · ${state.progress.xp} XP</small>
            </div>
            <span class="badge-count-pill">${unlockedBadges}/${state.badges.length} BADGE</span>
          </div>
          <div class="mini-stat-grid">
            <div><span>MODUL</span><strong>${completedMods.length}/21</strong></div>
            <div><span>FLAG</span><strong>${solvedFlags.size}/43</strong></div>
            <div><span>SOAL</span><strong>${solvedQuizzes.size + state.progress.solved_guided.length}</strong></div>
          </div>
        </div>

        <div class="side-card">
          <div class="side-card-head">
            <span>MISI MINGGUAN</span>
            <span>${weeklyDoneCount === 3 ? "🎁 PETI TERBUKA!" : `${weeklyDoneCount}/3 MISI`}</span>
          </div>
          ${renderMissionBar("Jawab 3 Kuis Cek Paham", Math.min(3, solvedQuizzes.size), 3)}
          ${renderMissionBar("Buka 2 Flag Praktik", Math.min(2, solvedFlags.size), 2)}
          ${renderMissionBar("Rakit & Boot 1 Lab 3D", Math.min(1, hwSolved), 1)}
        </div>

        <div class="side-card">
          <div class="side-card-head">
            <span>AKTIVITAS 28 HARI</span>
            <button type="button" class="link-btn" id="side-open-profile">Lihat Radar &rarr;</button>
          </div>
          <div class="hm-mini-grid">${miniCells.join("")}</div>
        </div>

        <div class="side-card cert-teaser">
          <span class="tier-kicker">RADAR SKILL &amp; SERTIFIKAT</span>
          <h4>Profil &amp; Sertifikat <em>SiberPress</em></h4>
          <p>Lihat <strong>Skill Matrix Radar Heksagonal</strong>, koleksi badges, dan unduh sertifikat atas nama <strong>${escapeHtml(state.progress.learner_name)}</strong>!</p>
          <button type="button" class="btn-outline" id="side-cert-btn">BUKA PROFIL &amp; RADAR</button>
        </div>
      </aside>
    </div>
    ${recapModalHtml}
  `;

  container.querySelector("#hero-continue")?.addEventListener("click", () => {
    handlers.onOpenModule(nextModule.id);
  });
  container.querySelector("#hero-coldboot")?.addEventListener("click", () => {
    handlers.onOpenLab3D("pc-desktop");
  });
  container.querySelector("#hero-recap")?.addEventListener("click", () => {
    sfx.playClick();
    ui.recapOpenTier = 0;
    ui.recapAnswers = {};
    ui.recapResultMsg = null;
    onUiChange();
  });
  container.querySelector("#side-open-profile")?.addEventListener("click", handlers.onOpenProfile);
  container.querySelector("#side-cert-btn")?.addEventListener("click", handlers.onOpenProfile);

  container.querySelectorAll<HTMLButtonElement>("[data-open-recap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.playClick();
      ui.recapOpenTier = Number(btn.dataset.openRecap ?? "0");
      ui.recapAnswers = {};
      ui.recapResultMsg = null;
      onUiChange();
    });
  });

  container.querySelector("#recap-close")?.addEventListener("click", () => {
    ui.recapOpenTier = null;
    onUiChange();
  });
  container.querySelector("#recap-overlay")?.addEventListener("click", (ev) => {
    if (ev.target === ev.currentTarget) {
      ui.recapOpenTier = null;
      onUiChange();
    }
  });
  container.querySelectorAll<HTMLButtonElement>("[data-rc-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [qid, oidx] = (btn.dataset.rcOpt ?? "").split("|");
      if (qid) {
        sfx.playClick();
        ui.recapAnswers[qid] = Number(oidx ?? "0");
        onUiChange();
      }
    });
  });
  container.querySelector("#btn-grade-recap")?.addEventListener("click", () => {
    const qs = getRecapQuestionsForTier(state, ui.recapOpenTier ?? 0);
    let right = 0;
    for (const q of qs) {
      if (ui.recapAnswers[q.id] === q.correct_index) right++;
    }
    const scorePct = qs.length > 0 ? Math.round((right / qs.length) * 100) : 0;
    const fb = handlers.onCompleteRecap(ui.recapOpenTier ?? 0, scorePct);
    ui.recapResultMsg = `${fb.message} (${right}/${qs.length} benar${fb.xp_gained > 0 ? ` · +${fb.xp_gained} XP` : ""})`;
    if (fb.ok) sfx.playPowerBoot();
    else sfx.playError();
    onUiChange();
  });

  container.querySelectorAll<HTMLButtonElement>("[data-wsmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.mode = (btn.dataset.wsmode as DashboardUiState["mode"]) ?? "winding";
      onUiChange();
    });
  });

  container.querySelectorAll<HTMLElement>("[data-open-mod]").forEach((el) => {
    el.addEventListener("click", (ev) => {
      if ((ev.target as HTMLElement).closest("[data-bookmark-mod]")) return;
      const id = el.dataset.openMod;
      if (id) handlers.onOpenModule(id);
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-bookmark-mod]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.bookmarkMod;
      if (id) handlers.onToggleBookmark(id);
    });
  });

  container.querySelector("#dash-search")?.addEventListener("input", (ev) => {
    ui.search = (ev.target as HTMLInputElement).value;
    onUiChange();
  });
  container.querySelector("#dash-tier-filter")?.addEventListener("change", (ev) => {
    ui.tierFilter = Number((ev.target as HTMLSelectElement).value);
    onUiChange();
  });
  container.querySelector("#dash-team-filter")?.addEventListener("change", (ev) => {
    ui.teamFilter = (ev.target as HTMLSelectElement).value;
    onUiChange();
  });
  container.querySelector("#dash-status-filter")?.addEventListener("change", (ev) => {
    ui.statusFilter = (ev.target as HTMLSelectElement).value as DashboardUiState["statusFilter"];
    onUiChange();
  });
  container.querySelector("#dash-sort-filter")?.addEventListener("change", (ev) => {
    ui.sortBy = (ev.target as HTMLSelectElement).value as DashboardUiState["sortBy"];
    onUiChange();
  });
  container.querySelector("#dash-clear-filters")?.addEventListener("click", () => {
    ui.search = "";
    ui.tierFilter = 0;
    ui.teamFilter = "ALL";
    ui.statusFilter = "all";
    ui.sortBy = "number";
    onUiChange();
  });
}

function getRecapQuestionsForTier(state: UiStateSnapshot, tierNum: number) {
  const all = state.interactive_sites.recap_questions;
  if (tierNum === 0) return all.slice(0, 4);
  const exact = all.filter((q) => q.tier_num === tierNum);
  return exact.length > 0 ? exact : all.slice(0, 3);
}

function renderRecapModal(state: UiStateSnapshot, ui: DashboardUiState): string {
  const tier = ui.recapOpenTier ?? 0;
  const qs = getRecapQuestionsForTier(state, tier);
  return `
    <div class="st-overlay" id="recap-overlay">
      <div class="recap-modal" role="dialog" aria-label="Topic Rewind Recap">
        <div class="rm-modal-rhead" style="margin-bottom:10px;">
          <span>⚡ TOPIC REWIND RECAP · ${tier === 0 ? "KUIS KILAT 5 MENIT LINTAS TINGKAT" : `KUNCI MATERI TINGKAT ${tier}`}</span>
          <button type="button" class="btn-outline" id="recap-close">TUTUP ✕</button>
        </div>
        <p style="margin:0 0 12px;color:var(--ink-secondary);font-size:14px;">Kunci ingatan materi penting lewat spaced-repetition singkat! Skor minimal 60% membuka bonus <strong>+50 XP</strong> &amp; menjaga streak.</p>
        <div class="recap-list">
          ${qs
            .map(
              (q, idx) => `
              <div class="quiz-card">
                <div class="quiz-q">
                  <span class="quiz-num">RECAP #${idx + 1} · ${escapeHtml(q.topic)}</span>
                  <p>${escapeHtml(q.prompt)}</p>
                </div>
                <div class="quiz-opts">
                  ${q.options
                    .map(
                      (opt, oIdx) => `
                      <button type="button" class="quiz-opt ${ui.recapAnswers[q.id] === oIdx ? "active-solid" : ""}" data-rc-opt="${q.id}|${oIdx}">
                        <span class="opt-letter">${String.fromCharCode(65 + oIdx)}</span>
                        <span>${escapeHtml(opt)}</span>
                      </button>`
                    )
                    .join("")}
                </div>
                ${
                  ui.recapResultMsg
                    ? `<div class="quiz-fb ${ui.recapAnswers[q.id] === q.correct_index ? "ok" : "err"}">${escapeHtml(q.explanation)}</div>`
                    : ""
                }
              </div>`
            )
            .join("")}
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="btn-primary" id="btn-grade-recap">✓ PERIKSA REWIND RECAP (+50 XP)</button>
          ${ui.recapResultMsg ? `<span class="flag-fb ok" style="margin:0;">${escapeHtml(ui.recapResultMsg)}</span>` : ""}
        </div>
      </div>
    </div>`;
}

function renderWindingPath(
  modules: LearningModule[],
  solvedFlags: Set<string>,
  currentModId: string
): string {
  const tiers = [1, 2, 3, 4, 5, 6];
  return tiers
    .map((tierNum) => {
      const mods = modules.filter((m) => m.tier_num === tierNum);
      if (mods.length === 0) return "";
      const tierDone = mods.every((m) => m.flags.every((f) => solvedFlags.has(f.id)));
      const nodesHtml = mods
        .map((m, idx) => {
          const done = m.flags.every((f) => solvedFlags.has(f.id));
          const isCurrent = m.id === currentModId;
          const offsetClass =
            idx % 4 === 1 ? "shift-right" : idx % 4 === 3 ? "shift-left" : "shift-center";
          return `
            <div class="wp-row ${offsetClass}">
              <button
                type="button"
                class="wp-node ${done ? "done" : ""} ${isCurrent ? "current" : ""}"
                data-open-mod="${m.id}"
              >
                ${isCurrent ? `<span class="wp-beacon">LANJUT DI SINI</span>` : ""}
                <span class="wp-circle">${done ? "✓" : `M${m.number}`}</span>
                <div class="wp-label">
                  <strong>${escapeHtml(m.title)}</strong>
                  <small>${escapeHtml(m.mode_tags.slice(0, 2).join(" · "))}</small>
                </div>
              </button>
            </div>`;
        })
        .join("");

      return `
        <div class="wp-tier-section">
          <div class="wp-tier-banner">
            <span>${escapeHtml(mods[0].tier)}</span>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn-mini recap-pill" data-open-recap="${tierNum}">⚡ Topic Rewind T${tierNum}</button>
              <span class="wp-chest ${tierDone ? "open" : ""}">
                ${tierDone ? "🎁 PETI TERBUKA!" : `🎁 Peti T${tierNum}`}
              </span>
            </div>
          </div>
          <div class="wp-trail">${nodesHtml}</div>
        </div>`;
    })
    .join("");
}

function renderModuleCard(
  m: LearningModule,
  solvedFlags: Set<string>,
  solvedQuizzes: Set<string>,
  bookmarks: Set<string>
): string {
  const flagsDone = m.flags.filter((f) => solvedFlags.has(f.id)).length;
  const qDone = m.quizzes.filter((q) => solvedQuizzes.has(q.id)).length;
  const done = flagsDone === m.flags.length;
  const saved = bookmarks.has(m.id);
  return `
    <div class="mod-card ${done ? "done" : ""}" data-open-mod="${m.id}" role="button" tabindex="0">
      <div class="mod-card-top">
        <span class="mod-card-num">TINGKAT ${m.tier_num} · MODUL ${m.number}</span>
        <button
          type="button"
          class="bm-btn ${saved ? "saved" : ""}"
          data-bookmark-mod="${m.id}"
          title="${saved ? "Hapus dari simpanan" : "Simpan modul"}"
        >${saved ? "★" : "☆"}</button>
      </div>
      <h4>${escapeHtml(m.title)}</h4>
      <p>${escapeHtml(m.subtitle)}</p>
      <div class="mod-card-foot">
        <div class="tag-mini-row">${m.mode_tags
          .slice(0, 2)
          .map((t) => `<span>${escapeHtml(t)}</span>`)
          .join("")}</div>
        <span class="mod-card-status">${done ? "✓ SELESAI" : `${flagsDone}/${m.flags.length} Flag · ${qDone}/${m.quizzes.length} Kuis`}</span>
      </div>
    </div>`;
}

function renderMissionBar(label: string, current: number, target: number): string {
  const pct = Math.min(100, Math.round((current / target) * 100));
  return `
    <div class="wm-item">
      <div class="wm-top"><span>${escapeHtml(label)}</span><strong>${current}/${target}</strong></div>
      <div class="wm-track"><div class="wm-fill ${pct === 100 ? "done" : ""}" style="width:${pct}%"></div></div>
    </div>`;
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
