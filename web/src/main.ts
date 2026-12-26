import "./styles.css";
import { HardwareLabView } from "./hardware-lab";
import { LabTerminal } from "./terminal";
import { TopologyVisualizer } from "./topology-canvas";
import type { LearningModule, UiStateSnapshot } from "./types";
import { LabBridge } from "./wasm-bridge";

const STORAGE_KEY = "siberpress_progress_v1";

async function bootstrap(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  root.innerHTML = `<div style="padding:48px;font-family:'IBM Plex Mono',monospace;">Memuat mesin Rust WebAssembly SiberPress...</div>`;

  const bridge = await LabBridge.create();

  // Restore saved local progress if present
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved) {
    bridge.importProgress(saved);
  }

  let state: UiStateSnapshot = bridge.getState();
  let activeModuleId = "modul-2";
  let revealedHints: Record<string, number> = {};
  let quizStatus: Record<string, { ok: boolean; msg: string }> = {};
  let flagFeedback: { ok: boolean; msg: string } | null = null;
  let activeLabTab: "network" | "hardware" = "network";
  let mobileView: "dossier" | "lab" = "dossier";

  root.innerHTML = `
    <header class="sp-header">
      <div class="sp-brand">
        <span class="sp-wordmark">Siber<em>Press</em></span>
        <span class="sp-edition-tag">RUST WASM · 0 LIMIT · LAB LEGAL</span>
      </div>
      <div class="sp-header-actions">
        <span id="xp-pill" class="sp-xp-pill">0 XP · 0 FLAG</span>
        <button id="btn-export" class="sp-btn" type="button">Ekspor JSON</button>
        <button id="btn-theme" class="sp-btn" type="button">Dark Mode</button>
        <button id="btn-reset" class="sp-btn sp-btn-danger" type="button">Reset Lab</button>
      </div>
    </header>

    <div class="mobile-toggle">
      <button id="mob-dossier" class="active" type="button">Materi &amp; Kuis</button>
      <button id="mob-lab" type="button">Lab Terminal &amp; Visual</button>
    </div>

    <main id="split-root" class="sp-split mobile-dossier">
      <section id="dossier-pane" class="sp-dossier"></section>

      <section class="sp-lab">
        <div class="lab-topbar">
          <div class="lab-tabs">
            <button id="tab-network" class="lab-tab active" type="button">Topologi 2D + Terminal</button>
            <button id="tab-hardware" class="lab-tab" type="button">Lab Hardware</button>
          </div>
          <div class="lab-legend">
            <span><span class="dot-g">●</span> Lolos</span>
            <span><span class="dot-r">●</span> Firewall Blokir</span>
            <span><span class="dot-y">●</span> Log IDS</span>
          </div>
        </div>

        <div id="pane-network" class="lab-pane">
          <div class="topology-wrap">
            <div id="topology-mount"></div>
          </div>
          <div id="packet-log" class="packet-log-feed">
            <div class="packet-log-item">Menunggu paket... ketik <code>scan 10.10.2.50</code> atau <code>nc 10.10.2.50 22</code> di terminal.</div>
          </div>
          <div id="terminal-mount" class="terminal-shell-wrap"></div>
        </div>

        <div id="pane-hardware" class="lab-pane hw-wrap hidden">
          <div id="hardware-mount"></div>
        </div>
      </section>
    </main>
  `;

  const dossierEl = document.getElementById("dossier-pane")!;
  const xpPill = document.getElementById("xp-pill")!;
  const splitRoot = document.getElementById("split-root")!;
  const topoMount = document.getElementById("topology-mount")!;
  const pktLog = document.getElementById("packet-log")!;
  const termMount = document.getElementById("terminal-mount")!;
  const hwMount = document.getElementById("hardware-mount")!;

  const visualizer = new TopologyVisualizer(topoMount, pktLog);

  const persistProgress = () => {
    window.localStorage.setItem(STORAGE_KEY, bridge.exportProgress());
  };

  const syncAll = () => {
    state = bridge.getState();
    persistProgress();
    xpPill.textContent = `${state.progress.xp} XP · ${state.progress.solved_flags.length} FLAG`;
    visualizer.update(state.network);
    hwView.render(state.hardware_scenarios);
    renderDossier();
  };

  const terminal = new LabTerminal(termMount, (line) => {
    const out = bridge.execCommand(line);
    if (out.packets.length > 0) {
      visualizer.animatePackets(out.packets);
    }
    syncAll();
    return out;
  });

  const hwView = new HardwareLabView(hwMount, (scId, slotId, partId) => {
    const res = bridge.installHardwarePart(scId, slotId, partId);
    syncAll();
    return res;
  });

  const switchLabTab = (tab: "network" | "hardware") => {
    activeLabTab = tab;
    document.getElementById("tab-network")!.classList.toggle("active", tab === "network");
    document.getElementById("tab-hardware")!.classList.toggle("active", tab === "hardware");
    document.getElementById("pane-network")!.classList.toggle("hidden", tab !== "network");
    document.getElementById("pane-hardware")!.classList.toggle("hidden", tab !== "hardware");
    if (tab === "network") {
      window.setTimeout(() => terminal.fit(), 30);
    }
  };

  document.getElementById("tab-network")!.addEventListener("click", () => switchLabTab("network"));
  document.getElementById("tab-hardware")!.addEventListener("click", () => switchLabTab("hardware"));

  document.getElementById("btn-theme")!.addEventListener("click", (ev) => {
    const dark = document.body.classList.toggle("dark-mode");
    (ev.currentTarget as HTMLButtonElement).textContent = dark ? "Paper Mode" : "Dark Mode";
  });

  document.getElementById("btn-reset")!.addEventListener("click", () => {
    bridge.resetLab();
    pktLog.innerHTML = `<div class="packet-log-item">Lab di-reset ke kondisi awal (progres XP & Flag tetap aman).</div>`;
    syncAll();
  });

  document.getElementById("btn-export")!.addEventListener("click", () => {
    const blob = new Blob([bridge.exportProgress()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "siberpress-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  const setMobileView = (view: "dossier" | "lab") => {
    mobileView = view;
    splitRoot.classList.toggle("mobile-dossier", view === "dossier");
    splitRoot.classList.toggle("mobile-lab", view === "lab");
    document.getElementById("mob-dossier")!.classList.toggle("active", view === "dossier");
    document.getElementById("mob-lab")!.classList.toggle("active", view === "lab");
    if (view === "lab") {
      window.setTimeout(() => terminal.fit(), 40);
    }
  };

  document.getElementById("mob-dossier")!.addEventListener("click", () => setMobileView("dossier"));
  document.getElementById("mob-lab")!.addEventListener("click", () => setMobileView("lab"));

  function renderDossier(): void {
    const mod: LearningModule =
      state.modules.find((m) => m.id === activeModuleId) ?? state.modules[0];
    if (!mod) return;

    const shownHintCount = revealedHints[mod.id] ?? 0;

    dossierEl.innerHTML = `
      <nav class="module-nav" aria-label="Pilih Modul">
        ${state.modules
          .map(
            (m) => `
          <button type="button" class="mod-chip ${m.id === mod.id ? "active" : ""}" data-mod="${m.id}">
            Modul ${m.number}: ${escapeHtml(m.title)}
          </button>`
          )
          .join("")}
      </nav>

      <div class="eyebrow">${escapeHtml(mod.tier)}</div>
      <h1 class="editorial-title">Modul ${mod.number}: <em>${escapeHtml(mod.title)}</em></h1>
      <p class="editorial-lead">${escapeHtml(mod.subtitle)}</p>

      <div class="tag-row">
        ${mod.mode_tags.map((t) => `<span class="meta-pill">${escapeHtml(t)}</span>`).join("")}
      </div>

      <section class="dossier-section">
        <h3>1. Penjelasan &amp; <em>Analogi Nyata</em></h3>
        <div class="analogy-box">${renderSimpleMarkdown(mod.analogy_md)}</div>
      </section>

      <section class="dossier-section">
        <h3>2. Eksperimen <em>Langsung</em></h3>
        <ul class="exp-list">
          ${mod.experiments
            .map((cmd, idx) => {
              const runnable = !cmd.startsWith("Buka tab");
              const pureCmd = cmd.split("   ")[0].trim();
              return `
                <li class="exp-item">
                  <code>${escapeHtml(cmd)}</code>
                  ${
                    runnable
                      ? `<button type="button" class="run-mini-btn" data-run="${escapeAttr(pureCmd)}">Jalankan →</button>`
                      : `<button type="button" class="run-mini-btn" data-open-hw="${idx}">Buka Lab →</button>`
                  }
                </li>`;
            })
            .join("")}
        </ul>
      </section>

      <section class="dossier-section">
        <h3>3. Kuis <em>Cek Paham</em> (+25 XP)</h3>
        ${mod.quizzes
          .map((q) => {
            const solved = state.progress.solved_quizzes.includes(q.id);
            const fb = quizStatus[q.id];
            return `
              <div class="quiz-card">
                <p class="quiz-prompt">${solved ? "✅ " : ""}${escapeHtml(q.prompt)}</p>
                <div class="quiz-options">
                  ${q.options
                    .map(
                      (opt, idx) => `
                    <button type="button" class="quiz-opt-btn" data-quiz="${q.id}" data-opt="${idx}">
                      ${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}
                    </button>`
                    )
                    .join("")}
                </div>
                ${
                  fb
                    ? `<div class="quiz-feedback ${fb.ok ? "ok" : "err"}">${escapeHtml(fb.msg)}</div>`
                    : ""
                }
              </div>`;
          })
          .join("")}
      </section>

      <section class="dossier-section">
        <h3>4. Misi Praktik &amp; <em>Verifikasi Flag</em></h3>
        ${mod.flags
          .map((f) => {
            const solved = state.progress.solved_flags.includes(f.id);
            return `
              <div class="flag-mission-card ${solved ? "solved" : ""}">
                <div class="eyebrow">${escapeHtml(f.team)} · +${f.xp} XP ${solved ? "· SELESAI ✓" : ""}</div>
                <strong>${escapeHtml(f.title)}</strong>
                <p style="margin:6px 0 0;color:var(--ink-muted);font-size:12.5px;">${escapeHtml(f.description)}</p>
              </div>`;
          })
          .join("")}

        <div class="flag-submit-row">
          <input id="flag-input" class="flag-input" type="text" placeholder="Tempel FLAG{...} di sini" />
          <button id="btn-submit-flag" class="sp-btn sp-btn-primary" type="button">Kirim Flag</button>
        </div>
        ${
          flagFeedback
            ? `<div class="quiz-feedback ${flagFeedback.ok ? "ok" : "err"}" style="margin-top:8px;">${escapeHtml(flagFeedback.msg)}</div>`
            : ""
        }

        <div style="margin-top:16px;">
          <button id="btn-next-hint" class="sp-btn" type="button" ${
            shownHintCount >= mod.hints.length ? "disabled" : ""
          }>
            Buka Petunjuk (${shownHintCount}/${mod.hints.length})
          </button>
          ${mod.hints
            .slice(0, shownHintCount)
            .map((h, i) => `<div class="hint-box"><strong>Hint ${i + 1}:</strong> ${escapeHtml(h)}</div>`)
            .join("")}
        </div>
      </section>

      <div class="legal-note">
        <strong>Disclaimer Edukasi Legal:</strong> Seluruh lab, terminal, dan jaringan SiberPress
        berjalan 100% terisolasi di dalam WebAssembly lokal di browser kamu — aman, gratis tanpa limit,
        dan tidak menyentuh server nyata pihak ketiga.
      </div>
    `;

    // Bind module tabs
    dossierEl.querySelectorAll<HTMLButtonElement>("[data-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeModuleId = btn.dataset.mod ?? "modul-2";
        flagFeedback = null;
        if (activeModuleId === "modul-0" && activeLabTab !== "hardware") {
          switchLabTab("hardware");
        } else if (activeModuleId !== "modul-0" && activeLabTab !== "network") {
          switchLabTab("network");
        }
        renderDossier();
      });
    });

    // Bind quick experiment buttons
    dossierEl.querySelectorAll<HTMLButtonElement>("[data-run]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cmd = btn.dataset.run ?? "";
        switchLabTab("network");
        if (mobileView === "dossier" && window.innerWidth <= 960) {
          setMobileView("lab");
        }
        terminal.runProgrammatic(cmd);
      });
    });

    dossierEl.querySelectorAll<HTMLButtonElement>("[data-open-hw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchLabTab("hardware");
        if (mobileView === "dossier" && window.innerWidth <= 960) {
          setMobileView("lab");
        }
      });
    });

    // Bind quizzes
    dossierEl.querySelectorAll<HTMLButtonElement>("[data-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qId = btn.dataset.quiz!;
        const idx = Number(btn.dataset.opt);
        const res = bridge.answerQuiz(qId, idx);
        quizStatus[qId] = {
          ok: res.ok,
          msg: res.xp_gained > 0 ? `${res.message} (+${res.xp_gained} XP)` : res.message
        };
        syncAll();
      });
    });

    // Bind flag submission
    const flagBtn = document.getElementById("btn-submit-flag");
    const flagInput = document.getElementById("flag-input") as HTMLInputElement | null;
    flagBtn?.addEventListener("click", () => {
      if (!flagInput) return;
      const val = flagInput.value.trim();
      if (!val) return;
      const res = bridge.submitFlag(val);
      flagFeedback = { ok: res.ok, msg: res.message };
      if (res.ok) flagInput.value = "";
      syncAll();
    });

    // Bind progressive hint reveal
    document.getElementById("btn-next-hint")?.addEventListener("click", () => {
      revealedHints[mod.id] = Math.min(mod.hints.length, shownHintCount + 1);
      renderDossier();
    });
  }

  syncAll();
}

function renderSimpleMarkdown(md: string): string {
  return md
    .split("\n")
    .map((line) => {
      const escaped = escapeHtml(line)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
      return `<p>${escaped}</p>`;
    })
    .join("");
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

bootstrap().catch((err) => {
  const root = document.getElementById("app");
  if (root) {
    root.innerHTML = `<pre style="padding:24px;color:#dd2c1e;">Gagal memuat SiberPress WASM: ${String(err)}</pre>`;
  }
});
