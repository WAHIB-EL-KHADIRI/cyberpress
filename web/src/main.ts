import "./styles.css";
import { CustomLabBuilder } from "./custom-lab-builder";
import { Hardware3DLab } from "./hardware3d-view";
import { getRankTitle, renderSkillTreeModal } from "./skill-tree";
import { LabTerminal } from "./terminal";
import { TopologyVisualizer } from "./topology-canvas";
import type { LearningModule, UiStateSnapshot } from "./types";
import { LabBridge } from "./wasm-bridge";

const STORAGE_PROGRESS = "siberpress_progress_v1";
const STORAGE_MODULE = "siberpress_module_v1";
const STORAGE_THEME = "siberpress_theme_v1";

interface AppRuntime {
  bridge: LabBridge;
  state: UiStateSnapshot;
  activeModuleId: string;
  activeTier: number;
  activeRightTab: "terminal" | "hardware" | "builder";
  activeMobilePane: "learn" | "lab";
  hintLevelByModule: Record<string, number>;
  quizFeedback: Record<string, { ok: boolean; text: string }>;
  flagFeedback: { ok: boolean; text: string } | null;
  topology: TopologyVisualizer | null;
  terminal: LabTerminal | null;
  hardwareLab: Hardware3DLab | null;
  customBuilder: CustomLabBuilder | null;
}

async function bootstrap(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  root.innerHTML = `
    <div class="boot-screen">
      <div class="wordmark">Siber<em>Press</em></div>
      <p class="boot-sub">Memuat mesin simulasi Rust &rarr; WebAssembly (21 Modul + Lab 3D Three.js)...</p>
    </div>
  `;

  try {
    const bridge = await LabBridge.create();

    // Auto-restore saved progress from localStorage
    const savedProgress = safeStorageGet(STORAGE_PROGRESS);
    if (savedProgress) {
      bridge.importProgress(savedProgress);
    }

    const savedTheme = safeStorageGet(STORAGE_THEME);
    if (savedTheme === "dark") {
      document.documentElement.classList.add("theme-dark");
    }

    const state = bridge.getState();
    const savedMod = safeStorageGet(STORAGE_MODULE);
    const initialMod =
      state.modules.find((m) => m.id === savedMod) ??
      state.modules.find((m) => m.id === "modul-2") ??
      state.modules[0];

    const rt: AppRuntime = {
      bridge,
      state,
      activeModuleId: initialMod.id,
      activeTier: initialMod.tier_num,
      activeRightTab: "terminal",
      activeMobilePane: "learn",
      hintLevelByModule: {},
      quizFeedback: {},
      flagFeedback: null,
      topology: null,
      terminal: null,
      hardwareLab: null,
      customBuilder: null
    };

    mountLayout(root, rt);
  } catch (err) {
    root.innerHTML = `
      <div class="boot-screen">
        <div class="wordmark">Siber<em>Press</em></div>
        <p class="boot-err">Gagal menginisialisasi Rust WASM: ${escapeHtml(String(err))}</p>
      </div>
    `;
  }
}

function mountLayout(root: HTMLElement, rt: AppRuntime): void {
  const isDark = document.documentElement.classList.contains("theme-dark");
  root.innerHTML = `
    <header class="masthead">
      <div class="masthead-left">
        <a class="wordmark" href="#top" id="brand-home">Siber<em>Press</em></a>
        <span class="masthead-tag">V1.0 · 21 MODUL · RUST WASM · 0 LIMIT</span>
      </div>
      <div class="masthead-right">
        <button type="button" class="btn-outline accent-cobalt" id="btn-skill-tree">PETA 21 MODUL</button>
        <div class="xp-badge" id="xp-badge">0 XP · 0 FLAG</div>
        <button type="button" class="btn-outline" id="btn-export">EKSPOR JSON</button>
        <button type="button" class="btn-outline" id="btn-import">IMPOR JSON</button>
        <input type="file" id="file-import" accept=".json" hidden />
        <button type="button" class="btn-outline" id="btn-theme">${isDark ? "PAPER MODE" : "DARK MODE"}</button>
        <button type="button" class="btn-outline danger" id="btn-reset">RESET LAB</button>
      </div>
    </header>

    <div class="mobile-switcher">
      <button type="button" class="mob-tab active" data-mob="learn">Materi &amp; Kuis</button>
      <button type="button" class="mob-tab" data-mob="lab">Lab Terminal &amp; 3D</button>
    </div>

    <main class="split-view" data-mobile-pane="learn">
      <section class="pane-learn" id="pane-learn"></section>

      <section class="pane-lab" id="pane-lab">
        <div class="lab-topbar">
          <div class="lab-tabs">
            <button type="button" class="lab-tab active" data-rtab="terminal">TOPOLOGI 2D + TERMINAL</button>
            <button type="button" class="lab-tab" data-rtab="hardware">LAB 3D (THREE.JS)</button>
            <button type="button" class="lab-tab" data-rtab="builder">CUSTOM LAB BUILDER</button>
          </div>
          <div class="packet-legend">
            <span><i class="dot green"></i> LOLOS</span>
            <span><i class="dot red"></i> BLOKIR</span>
            <span><i class="dot yellow"></i> IDS</span>
          </div>
        </div>

        <div class="lab-view-terminal" id="view-terminal">
          <div class="topology-wrap">
            <div id="topology-canvas"></div>
            <div class="packet-log" id="packet-log">
              <div class="packet-log-empty">Menunggu paket... klik chip eksperimen di kiri atau ketik <code>scan 10.10.2.50</code>.</div>
            </div>
          </div>
          <div class="terminal-shell-wrap" id="terminal-host"></div>
        </div>

        <div class="lab-view-hardware hidden" id="view-hardware"></div>
        <div class="lab-view-builder hidden" id="view-builder"></div>
      </section>
    </main>
  `;

  const topoEl = root.querySelector("#topology-canvas") as HTMLElement;
  const logEl = root.querySelector("#packet-log") as HTMLElement;
  const termEl = root.querySelector("#terminal-host") as HTMLElement;
  const hwEl = root.querySelector("#view-hardware") as HTMLElement;
  const builderEl = root.querySelector("#view-builder") as HTMLElement;

  rt.topology = new TopologyVisualizer(topoEl, logEl);
  rt.topology.update(rt.state.network);

  rt.terminal = new LabTerminal(termEl, rt.bridge.autocompleteCommands(), (line) => {
    const out = rt.bridge.execCommand(line);
    rt.state = rt.bridge.getState();
    rt.topology?.update(rt.state.network);
    if (out.packets.length > 0) {
      rt.topology?.animatePackets(out.packets);
    }
    if (out.flag_unlocked) {
      rt.flagFeedback = { ok: true, text: `Flag diterima via terminal! +${out.xp_gained} XP` };
      saveProgress(rt);
    }
    updateHeaderStats(rt);
    renderLearnPane(rt);
    return out;
  });

  rt.hardwareLab = new Hardware3DLab(hwEl, (scId, slotId, partId) => {
    const res = rt.bridge.installHardwarePart(scId, slotId, partId);
    rt.state = rt.bridge.getState();
    if (res.unlocked_flag) {
      rt.flagFeedback = { ok: true, text: `Lab 3D Selesai! ${res.unlocked_flag} otomatis tercatat!` };
      saveProgress(rt);
    }
    rt.hardwareLab?.update(rt.state.hardware_scenarios);
    updateHeaderStats(rt);
    renderLearnPane(rt);
    return res;
  });
  rt.hardwareLab.update(rt.state.hardware_scenarios);

  rt.customBuilder = new CustomLabBuilder(
    builderEl,
    (cfg) => {
      const res = rt.bridge.applyCustomLab(cfg);
      rt.state = rt.bridge.getState();
      rt.topology?.update(rt.state.network);
      if (res.ok) {
        switchRightTab(root, rt, "terminal");
        rt.terminal?.runProgrammatic("scan");
      }
      return res;
    },
    () => {
      rt.bridge.clearCustomLab();
      rt.state = rt.bridge.getState();
      rt.topology?.update(rt.state.network);
    }
  );

  // Header actions
  root.querySelector("#brand-home")?.addEventListener("click", (ev) => {
    ev.preventDefault();
    openSkillTree(rt);
  });

  root.querySelector("#btn-skill-tree")?.addEventListener("click", () => {
    openSkillTree(rt);
  });

  root.querySelector("#btn-theme")?.addEventListener("click", (ev) => {
    const dark = document.documentElement.classList.toggle("theme-dark");
    safeStorageSet(STORAGE_THEME, dark ? "dark" : "paper");
    (ev.currentTarget as HTMLButtonElement).textContent = dark ? "PAPER MODE" : "DARK MODE";
  });

  root.querySelector("#btn-reset")?.addEventListener("click", () => {
    rt.bridge.resetLab();
    rt.state = rt.bridge.getState();
    rt.topology?.update(rt.state.network);
    rt.hardwareLab?.update(rt.state.hardware_scenarios);
    logEl.innerHTML = `<div class="packet-log-empty">Lab di-reset bersih! XP &amp; Flag kamu tetap tersimpan aman.</div>`;
    renderLearnPane(rt);
  });

  root.querySelector("#btn-export")?.addEventListener("click", () => {
    const json = rt.bridge.exportProgress();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "siberpress-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  const fileInput = root.querySelector("#file-import") as HTMLInputElement;
  root.querySelector("#btn-import")?.addEventListener("click", () => {
    fileInput.click();
  });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const fb = rt.bridge.importProgress(text);
    rt.state = rt.bridge.getState();
    rt.flagFeedback = { ok: fb.ok, text: fb.message };
    if (fb.ok) saveProgress(rt);
    updateHeaderStats(rt);
    renderLearnPane(rt);
    fileInput.value = "";
  });

  // Right pane tabs
  root.querySelectorAll<HTMLButtonElement>(".lab-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = (btn.dataset.rtab as "terminal" | "hardware" | "builder") ?? "terminal";
      switchRightTab(root, rt, target);
    });
  });

  // Mobile switcher
  root.querySelectorAll<HTMLButtonElement>(".mob-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pane = (btn.dataset.mob as "learn" | "lab") ?? "learn";
      switchMobilePane(root, rt, pane);
    });
  });

  updateHeaderStats(rt);
  renderLearnPane(rt);
}

function switchRightTab(
  root: HTMLElement,
  rt: AppRuntime,
  tab: "terminal" | "hardware" | "builder"
): void {
  rt.activeRightTab = tab;
  root.querySelectorAll<HTMLButtonElement>(".lab-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.rtab === tab);
  });
  root.querySelector("#view-terminal")?.classList.toggle("hidden", tab !== "terminal");
  root.querySelector("#view-hardware")?.classList.toggle("hidden", tab !== "hardware");
  root.querySelector("#view-builder")?.classList.toggle("hidden", tab !== "builder");
  if (tab === "terminal") {
    window.setTimeout(() => rt.terminal?.fit(), 30);
  } else if (tab === "hardware") {
    window.setTimeout(() => rt.hardwareLab?.resize(), 40);
  }
}

function switchMobilePane(root: HTMLElement, rt: AppRuntime, pane: "learn" | "lab"): void {
  rt.activeMobilePane = pane;
  root.querySelectorAll<HTMLButtonElement>(".mob-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mob === pane);
  });
  root.querySelector(".split-view")?.setAttribute("data-mobile-pane", pane);
  if (pane === "lab") {
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLab?.resize();
    }, 50);
  }
}

function openSkillTree(rt: AppRuntime): void {
  const existing = document.querySelector(".st-overlay");
  if (existing) existing.remove();
  const modal = renderSkillTreeModal(
    rt.state.modules,
    rt.state.progress,
    rt.activeModuleId,
    (modId) => selectModule(rt, modId),
    () => modal.remove()
  );
  document.body.appendChild(modal);
}

function selectModule(rt: AppRuntime, moduleId: string): void {
  const mod = rt.state.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  rt.activeModuleId = mod.id;
  rt.activeTier = mod.tier_num;
  rt.flagFeedback = null;
  safeStorageSet(STORAGE_MODULE, mod.id);
  renderLearnPane(rt);
  const learnEl = document.getElementById("pane-learn");
  if (learnEl) learnEl.scrollTop = 0;

  // Helpful automatic tab hint for Modul 11 (3D) & Modul 19 (Builder)
  const root = document.getElementById("app");
  if (root) {
    if (mod.number === 11 && rt.activeRightTab !== "hardware") {
      switchRightTab(root, rt, "hardware");
    } else if (mod.number === 19 && rt.activeRightTab !== "builder") {
      switchRightTab(root, rt, "builder");
    }
  }
}

function updateHeaderStats(rt: AppRuntime): void {
  const badge = document.getElementById("xp-badge");
  if (!badge) return;
  const totalFlags = rt.state.modules.reduce((acc, m) => acc + m.flags.length, 0);
  const rank = getRankTitle(rt.state.progress.xp);
  badge.textContent = `${rt.state.progress.xp} XP · ${rt.state.progress.solved_flags.length}/${totalFlags} FLAG`;
  badge.title = `Peringkat: ${rank} (Auto-Save aktif)`;
}

function saveProgress(rt: AppRuntime): void {
  safeStorageSet(STORAGE_PROGRESS, rt.bridge.exportProgress());
}

function renderLearnPane(rt: AppRuntime): void {
  const pane = document.getElementById("pane-learn");
  if (!pane) return;

  const mod = rt.state.modules.find((m) => m.id === rt.activeModuleId) ?? rt.state.modules[0];
  if (!mod) return;

  const solvedFlags = new Set(rt.state.progress.solved_flags);
  const solvedQuizzes = new Set(rt.state.progress.solved_quizzes);
  const hintCount = rt.hintLevelByModule[mod.id] ?? 0;
  const modIdx = rt.state.modules.findIndex((m) => m.id === mod.id);
  const prevMod = modIdx > 0 ? rt.state.modules[modIdx - 1] : null;
  const nextMod = modIdx < rt.state.modules.length - 1 ? rt.state.modules[modIdx + 1] : null;

  const tierTabs = [1, 2, 3, 4, 5, 6]
    .map((t) => {
      const modsInTier = rt.state.modules.filter((m) => m.tier_num === t);
      const doneInTier = modsInTier.filter((m) =>
        m.flags.every((f) => solvedFlags.has(f.id))
      ).length;
      return `
        <button type="button" class="tier-pill ${t === rt.activeTier ? "active" : ""}" data-tier="${t}">
          T${t} <small>${doneInTier}/${modsInTier.length}</small>
        </button>`;
    })
    .join("");

  const tierModules = rt.state.modules.filter((m) => m.tier_num === rt.activeTier);
  const modNavHtml = tierModules
    .map((m) => {
      const done = m.flags.every((f) => solvedFlags.has(f.id));
      return `
        <button
          type="button"
          class="mod-pill ${m.id === mod.id ? "active" : ""} ${done ? "done" : ""}"
          data-mod="${m.id}"
        >${done ? "✓ " : ""}M${m.number}: ${escapeHtml(m.title)}</button>`;
    })
    .join("");

  const expChipsHtml = mod.experiments
    .map(
      (cmd) => `
        <button type="button" class="exp-chip" data-run-cmd="${escapeAttr(cmd)}" title="Klik untuk langsung menjalankan di terminal">
          <span class="exp-play">▶</span>
          <code>${escapeHtml(cmd)}</code>
        </button>`
    )
    .join("");

  const hintsHtml = mod.hints
    .slice(0, hintCount)
    .map(
      (h, idx) => `
        <div class="hint-item">
          <span class="hint-lvl">PETUNJUK #${idx + 1}</span>
          <p>${formatInlineMarkdown(h)}</p>
        </div>`
    )
    .join("");

  const quizzesHtml = mod.quizzes
    .map((q, qIdx) => {
      const fb = rt.quizFeedback[q.id];
      const alreadySolved = solvedQuizzes.has(q.id);
      const opts = q.options
        .map(
          (opt, oIdx) => `
            <button type="button" class="quiz-opt" data-qid="${q.id}" data-oidx="${oIdx}">
              <span class="opt-letter">${String.fromCharCode(65 + oIdx)}</span>
              <span>${formatInlineMarkdown(opt)}</span>
            </button>`
        )
        .join("");

      return `
        <div class="quiz-card ${alreadySolved ? "solved" : ""}">
          <div class="quiz-q">
            <span class="quiz-num">SOAL ${qIdx + 1} ${alreadySolved ? "· ✓ BENAR" : ""}</span>
            <p>${formatInlineMarkdown(q.prompt)}</p>
          </div>
          <div class="quiz-opts">${opts}</div>
          ${fb ? `<div class="quiz-fb ${fb.ok ? "ok" : "err"}">${formatInlineMarkdown(fb.text)}</div>` : ""}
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
          <p>${formatInlineMarkdown(f.description)}</p>
        </div>`;
    })
    .join("");

  pane.innerHTML = `
    <div class="tier-nav-bar">
      <div class="tier-pills">${tierTabs}</div>
      <button type="button" class="btn-mini" id="inline-map-btn">SEMUA 21 MODUL</button>
    </div>
    <nav class="mod-nav">${modNavHtml}</nav>

    <article class="editorial-article">
      <div class="article-kicker">${escapeHtml(mod.tier)}</div>
      <h1 class="article-title">Modul ${mod.number}: <em>${escapeHtml(mod.title)}</em></h1>
      <p class="article-subtitle">${escapeHtml(mod.subtitle)}</p>

      <div class="tag-row">
        ${mod.mode_tags.map((t) => `<span class="meta-tag">${escapeHtml(t)}</span>`).join("")}
      </div>

      <section class="ed-section">
        <h2>1. Penjelasan &amp; <em>Analogi Nyata</em></h2>
        <div class="analogy-box">${renderParagraphs(mod.analogy_md)}</div>
      </section>

      <section class="ed-section">
        <h2>2. Eksperimen <em>Langsung</em> <small class="exp-tip">(Klik untuk jalankan di terminal)</small></h2>
        <div class="exp-list">${expChipsHtml}</div>
      </section>

      <section class="ed-section">
        <h2>3. Kuis <em>Cek Paham</em></h2>
        <div class="quiz-stack">${quizzesHtml}</div>
      </section>

      <section class="ed-section">
        <h2>4. Misi Praktik &amp; <em>Verifikasi Flag</em></h2>
        <div class="mission-stack">${missionsHtml}</div>

        <form class="flag-form" id="flag-form">
          <input type="text" id="flag-input" placeholder="Masukkan FLAG{...} hasil praktikmu di sini" autocomplete="off" />
          <button type="submit" class="btn-primary">KIRIM FLAG</button>
        </form>
        ${
          rt.flagFeedback
            ? `<div class="flag-fb ${rt.flagFeedback.ok ? "ok" : "err"}">${escapeHtml(rt.flagFeedback.text)}</div>`
            : ""
        }

        <div class="hints-box">
          <div class="hints-head">
            <span>PROGRESSIVE HINTS (${hintCount}/${mod.hints.length})</span>
            ${
              hintCount < mod.hints.length
                ? `<button type="button" class="btn-hint" id="btn-next-hint">BUKA PETUNJUK #${hintCount + 1}</button>`
                : `<span class="hints-done">Semua petunjuk terbuka</span>`
            }
          </div>
          ${hintsHtml}
        </div>
      </section>

      <div class="mod-pager">
        ${
          prevMod
            ? `<button type="button" class="btn-outline" data-pager="${prevMod.id}">&larr; Modul ${prevMod.number}</button>`
            : `<span></span>`
        }
        ${
          nextMod
            ? `<button type="button" class="btn-primary" data-pager="${nextMod.id}">Lanjut Modul ${nextMod.number} &rarr;</button>`
            : `<button type="button" class="btn-primary" id="btn-pager-map">Lihat Peta Kelulusan &rarr;</button>`
        }
      </div>

      <footer class="legal-footer">
        <strong>Legal &amp; Privasi:</strong> Seluruh praktik di SiberPress v1.0 berjalan 100% lokal di browser via Rust WebAssembly (0 paket dikirim ke jaringan luar, 0 biaya server, 0 limit jam). Progres tersimpan otomatis di browser (Auto-Save). Gunakan ilmu cybersecurity hanya di lab legal &amp; untuk pertahanan.
      </footer>
    </article>
  `;

  pane.querySelectorAll<HTMLButtonElement>(".tier-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = Number(btn.dataset.tier);
      if (t >= 1 && t <= 6) {
        rt.activeTier = t;
        const firstInTier = rt.state.modules.find((m) => m.tier_num === t);
        if (firstInTier) {
          selectModule(rt, firstInTier.id);
        } else {
          renderLearnPane(rt);
        }
      }
    });
  });

  pane.querySelector("#inline-map-btn")?.addEventListener("click", () => openSkillTree(rt));
  pane.querySelector("#btn-pager-map")?.addEventListener("click", () => openSkillTree(rt));

  pane.querySelectorAll<HTMLButtonElement>(".mod-pill, [data-pager]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.mod ?? btn.dataset.pager;
      if (id) selectModule(rt, id);
    });
  });

  pane.querySelectorAll<HTMLButtonElement>("[data-run-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.runCmd;
      const appRoot = document.getElementById("app");
      if (!cmd || !appRoot) return;
      switchRightTab(appRoot, rt, "terminal");
      if (window.innerWidth <= 1024) {
        switchMobilePane(appRoot, rt, "lab");
      }
      rt.terminal?.runProgrammatic(cmd);
    });
  });

  pane.querySelectorAll<HTMLButtonElement>(".quiz-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qid = btn.dataset.qid ?? "";
      const oidx = Number(btn.dataset.oidx ?? "0");
      const fb = rt.bridge.answerQuiz(qid, oidx);
      rt.state = rt.bridge.getState();
      rt.quizFeedback[qid] = {
        ok: fb.ok,
        text: fb.xp_gained > 0 ? `${fb.message} (+${fb.xp_gained} XP)` : fb.message
      };
      if (fb.ok) saveProgress(rt);
      updateHeaderStats(rt);
      renderLearnPane(rt);
    });
  });

  pane.querySelector("#flag-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const input = pane.querySelector("#flag-input") as HTMLInputElement;
    const val = input.value.trim();
    if (!val) return;
    const fb = rt.bridge.submitFlag(val);
    rt.state = rt.bridge.getState();
    rt.flagFeedback = { ok: fb.ok, text: fb.message };
    if (fb.ok) saveProgress(rt);
    updateHeaderStats(rt);
    renderLearnPane(rt);
  });

  pane.querySelector("#btn-next-hint")?.addEventListener("click", () => {
    rt.hintLevelByModule[mod.id] = Math.min(mod.hints.length, hintCount + 1);
    renderLearnPane(rt);
  });
}

function renderParagraphs(md: string): string {
  return md
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => `<p>${formatInlineMarkdown(line)}</p>`)
    .join("");
}

function formatInlineMarkdown(raw: string): string {
  return escapeHtml(raw)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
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

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

void bootstrap();
