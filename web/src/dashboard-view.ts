import { getRankTitle } from "./skill-tree";
import type { LearningModule, UiStateSnapshot } from "./types";

export interface DashboardHandlers {
  onOpenModule: (moduleId: string) => void;
  onOpenLab3D: (scenarioId?: string) => void;
  onOpenProfile: () => void;
  onToggleBookmark: (moduleId: string) => void;
}

export interface DashboardUiState {
  mode: "winding" | "classic" | "saved";
  search: string;
  tierFilter: number;
  statusFilter: "all" | "todo" | "done";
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
      // Allow yesterday's streak to stay alive before today's first action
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
  const pct = totalFlags > 0 ? Math.round((solvedFlags.size / totalFlags) * 100) : 0;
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

  let mainContentHtml = "";
  if (ui.mode === "winding") {
    mainContentHtml = renderWindingPath(state.modules, solvedFlags, nextModule.id);
  } else if (ui.mode === "saved") {
    const savedMods = state.modules.filter((m) => bookmarks.has(m.id));
    mainContentHtml =
      savedMods.length === 0
        ? `<div class="dash-empty">
             <h4>Belum ada modul yang disimpan</h4>
             <p>Klik ikon bintang (☆) di modul mana pun pada <strong>Classic View</strong> atau di dalam <strong>Ruang Belajar</strong> untuk menyimpan modul favoritmu.</p>
           </div>`
        : `<div class="classic-grid">${savedMods
            .map((m) => renderModuleCard(m, solvedFlags, solvedQuizzes, bookmarks))
            .join("")}</div>`;
  } else {
    const q = ui.search.trim().toLowerCase();
    const filtered = state.modules.filter((m) => {
      if (ui.tierFilter > 0 && m.tier_num !== ui.tierFilter) return false;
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

    mainContentHtml = `
      <div class="classic-filters">
        <input type="search" id="dash-search" placeholder="Cari modul, protokol, atau topik (cth: firewall, rust, 3d, owasp)..." value="${escapeAttr(ui.search)}" />
        <select id="dash-tier-filter">
          <option value="0" ${ui.tierFilter === 0 ? "selected" : ""}>Semua Tingkat (1-6)</option>
          <option value="1" ${ui.tierFilter === 1 ? "selected" : ""}>Tingkat 1 · Fondasi &amp; Web</option>
          <option value="2" ${ui.tierFilter === 2 ? "selected" : ""}>Tingkat 2 · Linux, Git &amp; Python</option>
          <option value="3" ${ui.tierFilter === 3 ? "selected" : ""}>Tingkat 3 · Frontend &amp; 3D</option>
          <option value="4" ${ui.tierFilter === 4 ? "selected" : ""}>Tingkat 4 · Rust, WASM &amp; SQL</option>
          <option value="5" ${ui.tierFilter === 5 ? "selected" : ""}>Tingkat 5 · Cybersecurity</option>
          <option value="6" ${ui.tierFilter === 6 ? "selected" : ""}>Tingkat 6 · Builder &amp; Produksi</option>
        </select>
        <select id="dash-status-filter">
          <option value="all" ${ui.statusFilter === "all" ? "selected" : ""}>Semua Status</option>
          <option value="todo" ${ui.statusFilter === "todo" ? "selected" : ""}>Belum Tuntas</option>
          <option value="done" ${ui.statusFilter === "done" ? "selected" : ""}>Sudah Tuntas</option>
        </select>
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

  container.innerHTML = `
    <div class="dash-shell">
      <div class="dash-main">
        <section class="dash-hero">
          <div class="dash-hero-copy">
            <span class="tier-kicker">SIBERPRESS V2.0 · 100% GRATIS · 0 PAYWALL · 0 LIMIT JAM</span>
            <h1>Halo, <em>${escapeHtml(state.progress.learner_name)}</em>! Siap lanjut petualanganmu?</h1>
            <p>Semua 21 Modul dari Nol sampai Mahir terbuka bebas tanpa batasan waktu — lengkap dengan <strong>Lab 3D Cold Boot</strong>, Terminal Rust WASM, dan Mentor Kontekstual.</p>
            <div class="dash-hero-actions">
              <button type="button" class="btn-primary" id="hero-continue">
                ▶ LANJUT MODUL ${nextModule.number}: ${escapeHtml(nextModule.title)}
              </button>
              <button type="button" class="btn-outline accent-cobalt" id="hero-coldboot">
                ⚙ BUKA LAB 3D COLD BOOT (INSIDE A COMPUTER)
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
            <small>${completedMods.length}/21 Modul · ${solvedFlags.size}/${totalFlags} Flag</small>
          </div>
        </section>

        <section class="dash-workspace">
          <div class="dash-ws-header">
            <div class="dash-ws-tabs">
              <button type="button" class="ws-tab ${ui.mode === "winding" ? "active" : ""}" data-wsmode="winding">
                PETA JALUR (WINDING PATH)
              </button>
              <button type="button" class="ws-tab ${ui.mode === "classic" ? "active" : ""}" data-wsmode="classic">
                CLASSIC VIEW (KATALOG 21 MODUL)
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
            <span>STATISTIK &amp; PERINGKAT</span>
            <span class="streak-chip">🔥 ${streak} HARI</span>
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
            <div><span>FLAG</span><strong>${solvedFlags.size}/${totalFlags}</strong></div>
            <div><span>KUIS</span><strong>${solvedQuizzes.size}/42</strong></div>
          </div>
        </div>

        <div class="side-card">
          <div class="side-card-head">
            <span>MISI MINGGUAN</span>
            <span>TARGET BELAJAR</span>
          </div>
          ${renderMissionBar("Jawab 3 Kuis Cek Paham", Math.min(3, solvedQuizzes.size), 3)}
          ${renderMissionBar("Buka 2 Flag Praktik", Math.min(2, solvedFlags.size), 2)}
          ${renderMissionBar("Rakit & Boot 1 Lab 3D", Math.min(1, hwSolved), 1)}
        </div>

        <div class="side-card">
          <div class="side-card-head">
            <span>AKTIVITAS 28 HARI</span>
            <button type="button" class="link-btn" id="side-open-profile">Lihat Profil &rarr;</button>
          </div>
          <div class="hm-mini-grid">${miniCells.join("")}</div>
        </div>

        <div class="side-card cert-teaser">
          <span class="tier-kicker">SERTIFIKAT KELULUSAN</span>
          <h4>Sertifikat Editorial <em>SiberPress</em></h4>
          <p>Progresmu saat ini <strong>${pct}%</strong>. Lihat pratinjau sertifikat atas nama <strong>${escapeHtml(state.progress.learner_name)}</strong> dan koleksi 8 badge-mu!</p>
          <button type="button" class="btn-outline" id="side-cert-btn">BUKA PROFIL &amp; SERTIFIKAT</button>
        </div>
      </aside>
    </div>
  `;

  container.querySelector("#hero-continue")?.addEventListener("click", () => {
    handlers.onOpenModule(nextModule.id);
  });
  container.querySelector("#hero-coldboot")?.addEventListener("click", () => {
    handlers.onOpenLab3D("pc-desktop");
  });
  container.querySelector("#side-open-profile")?.addEventListener("click", handlers.onOpenProfile);
  container.querySelector("#side-cert-btn")?.addEventListener("click", handlers.onOpenProfile);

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
  container.querySelector("#dash-status-filter")?.addEventListener("change", (ev) => {
    ui.statusFilter = (ev.target as HTMLSelectElement).value as DashboardUiState["statusFilter"];
    onUiChange();
  });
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
            <span class="wp-chest ${tierDone ? "open" : ""}">
              ${tierDone ? "🎁 PETI TINGKAT TERBUKA!" : `🎁 Peti Milestone T${tierNum}`}
            </span>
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
