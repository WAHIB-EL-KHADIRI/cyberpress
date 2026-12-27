import "./styles.css";
import { CustomLabBuilder } from "./custom-lab-builder";
import {
  computeStreakDays,
  renderDashboardView,
  toLocalIsoDate,
  type DashboardUiState
} from "./dashboard-view";
import { createInitialEchoState, renderEchoTutor, type EchoUiState } from "./echo-tutor";
import { Hardware3DLab } from "./hardware3d-view";
import { renderLearnHubView, type LearnHubUiState } from "./learn-hub-view";
import { renderLearnRoomPane, type LearnRoomState } from "./learn-room";
import {
  createInitialAgentState,
  createInitialOsintState,
  renderAgentSandboxMiniApp,
  renderOsintMiniApp,
  type AgentMiniAppState,
  type OsintMiniAppState
} from "./mini-apps";
import {
  createInitialPracticeState,
  renderPracticeHubView,
  type PracticeHubUiState
} from "./practice-hub-view";
import { renderProfileView } from "./profile-view";
import { sfx } from "./sfx";
import { getRankTitle } from "./skill-tree";
import { LabTerminal } from "./terminal";
import { TopologyVisualizer } from "./topology-canvas";
import type { GlossaryEntry, SimpleFeedback, UiStateSnapshot } from "./types";
import {
  createInitialViewSitesState,
  getViewSiteMeta,
  renderInteractiveViewSite,
  type ViewSiteKind,
  type ViewSitesUiState
} from "./view-sites";
import { LabBridge } from "./wasm-bridge";

const STORAGE_PROGRESS = "siberpress_progress_v1";
const STORAGE_MODULE = "siberpress_module_v1";
const STORAGE_THEME = "siberpress_theme_v1";
const BONUS_FLAGS_COUNT = 17;

type AppView = "dashboard" | "learnhub" | "learn" | "practice" | "lab3d" | "profile";
type RightLabTab =
  | "terminal"
  | "hardware"
  | "osint"
  | "agent"
  | "builder"
  | ViewSiteKind;

interface DockTabItem {
  id: RightLabTab;
  icon: string;
  label: string;
  closable: boolean;
}

interface AppRuntime {
  bridge: LabBridge;
  state: UiStateSnapshot;
  activeView: AppView;
  activeModuleId: string;
  activeRightTab: RightLabTab;
  dockTabs: DockTabItem[];
  splitVisible: boolean;
  activeMobilePane: "learn" | "lab";
  splitPct: number;
  labFullscreen: boolean;
  lastCmd: string;
  lastOut: string;
  dashboardUi: DashboardUiState;
  learnHubUi: LearnHubUiState;
  practiceUi: PracticeHubUiState;
  osintUi: OsintMiniAppState;
  agentUi: AgentMiniAppState;
  viewSitesUi: ViewSitesUiState;
  echoUi: EchoUiState;
  roomState: LearnRoomState;
  topology: TopologyVisualizer | null;
  terminal: LabTerminal | null;
  hardwareLabRoom: Hardware3DLab | null;
  hardwareLabSolo: Hardware3DLab | null;
  customBuilder: CustomLabBuilder | null;
}

async function bootstrap(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;

  root.innerHTML = `
    <div class="boot-screen">
      <div class="wordmark">Siber<em>Press</em> <span class="ver-pill">v4.0</span></div>
      <p class="boot-sub">Memuat otak Rust WASM, Lab 3D Multi-Bagian (7+3), 6 View Sites &amp; Echo Mentor 3-Kolom...</p>
    </div>
  `;

  try {
    const bridge = await LabBridge.create();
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
      state.modules.find((m) => m.id === "modul-1") ??
      state.modules[0];

    const rt: AppRuntime = {
      bridge,
      state,
      activeView: "dashboard",
      activeModuleId: initialMod.id,
      activeRightTab: "terminal",
      dockTabs: [{ id: "terminal", icon: "💻", label: "Topologi 2D + Terminal", closable: false }],
      splitVisible: true,
      activeMobilePane: "learn",
      splitPct: 46,
      labFullscreen: false,
      lastCmd: "",
      lastOut: "",
      dashboardUi: {
        mode: "winding",
        search: "",
        tierFilter: 0,
        teamFilter: "ALL",
        statusFilter: "all",
        sortBy: "number",
        recapOpenTier: null,
        recapAnswers: {},
        recapResultMsg: null
      },
      learnHubUi: {
        tab: "roadmap",
        selectedNodeId: null,
        careerQuizOpen: false,
        careerQuizAnswer: null
      },
      practiceUi: createInitialPracticeState(),
      osintUi: createInitialOsintState(),
      agentUi: createInitialAgentState(),
      viewSitesUi: createInitialViewSitesState(),
      echoUi: createInitialEchoState(),
      roomState: {
        openTask: 1,
        mentorOpen: false,
        mentorReply: null,
        hintLevelByModule: {},
        quizFeedback: {},
        guidedFeedback: {},
        guidedHintsOpen: {},
        whyOpenByModule: {},
        warmupAnswerByModule: {},
        flagFeedback: null,
        copiedIpFlash: false
      },
      topology: null,
      terminal: null,
      hardwareLabRoom: null,
      hardwareLabSolo: null,
      customBuilder: null
    };

    mountApp(root, rt);
  } catch (err) {
    root.innerHTML = `
      <div class="boot-screen">
        <div class="wordmark">Siber<em>Press</em></div>
        <p class="boot-err">Gagal menginisialisasi Rust WASM: ${escapeHtml(String(err))}</p>
      </div>
    `;
  }
}

function mountApp(root: HTMLElement, rt: AppRuntime): void {
  const isDark = document.documentElement.classList.contains("theme-dark");

  root.innerHTML = `
    <header class="masthead">
      <div class="masthead-left">
        <a class="wordmark" href="#dashboard" id="brand-home">Siber<em>Press</em></a>
        <nav class="top-nav" aria-label="Navigasi Utama">
          <button type="button" class="nav-link active" data-nav="dashboard">Dashboard</button>
          <button type="button" class="nav-link" data-nav="learnhub">Learn</button>
          <button type="button" class="nav-link" data-nav="learn">Ruang Belajar</button>
          <button type="button" class="nav-link" data-nav="practice">Practice</button>
          <button type="button" class="nav-link" data-nav="lab3d">Lab 3D</button>
          <button type="button" class="nav-link" data-nav="profile">Profil</button>
        </nav>
      </div>
      <div class="masthead-right">
        <span class="streak-pill" id="streak-pill" title="Streak belajar harian">🔥 0 Hari</span>
        <div class="xp-badge" id="xp-badge">0 XP · 0/43 FLAG</div>
        <button type="button" class="btn-outline" id="btn-export">EKSPOR</button>
        <button type="button" class="btn-outline" id="btn-import">IMPOR</button>
        <input type="file" id="file-import" accept=".json" hidden />
        <button type="button" class="btn-outline" id="btn-theme">${isDark ? "PAPER" : "DARK"}</button>
        <button type="button" class="btn-outline danger" id="btn-reset">RESET LAB</button>
      </div>
    </header>

    <section class="page-view" id="view-dashboard"></section>
    <section class="page-view hidden" id="view-learnhub"></section>

    <section class="page-view hidden" id="view-learn-wrap">
      <div class="mobile-switcher">
        <button type="button" class="mob-tab active" data-mob="learn">Materi &amp; Task</button>
        <button type="button" class="mob-tab" data-mob="lab">Terminal &amp; View Site</button>
      </div>

      <div class="room-3col-shell" id="room-3col-shell">
        <aside class="echo-dock-col hidden" id="echo-dock-col"></aside>

        <main class="split-view" id="split-view" data-mobile-pane="learn">
          <section class="pane-learn" id="pane-learn"></section>

          <div class="split-resizer" id="split-resizer" title="Geser kiri/kanan untuk ubah lebar panel"></div>

          <section class="pane-lab" id="pane-lab">
            <div class="lab-topbar">
              <div class="lab-tabs">
                <button type="button" class="lab-tab active" data-rtab="terminal">💻 TERMINAL</button>
                <button type="button" class="lab-tab" data-rtab="site-dns">🌐 DNS</button>
                <button type="button" class="lab-tab" data-rtab="site-http">🌍 HTTP</button>
                <button type="button" class="lab-tab" data-rtab="site-lan">📡 LAN</button>
                <button type="button" class="lab-tab" data-rtab="site-forensics">🧪 FORENSIK</button>
                <button type="button" class="lab-tab" data-rtab="site-phishing">🔍 PHISHING</button>
                <button type="button" class="lab-tab" data-rtab="site-crypto">🔐 KRIPTO/CODE</button>
                <button type="button" class="lab-tab" data-rtab="hardware">⚙ 3D</button>
                <button type="button" class="lab-tab" data-rtab="osint">🔎 OSINT</button>
                <button type="button" class="lab-tab" data-rtab="agent">🤖 AI</button>
                <button type="button" class="lab-tab" data-rtab="builder">🛠 BUILDER</button>
              </div>
              <div class="lab-topbar-right">
                <button type="button" class="btn-mini" id="btn-lab-full" title="Perbesar panel lab layar penuh">⛶</button>
              </div>
            </div>

            <div class="lab-view-terminal" id="view-terminal">
              <div class="topology-wrap">
                <div id="topology-canvas"></div>
                <div class="packet-log" id="packet-log">
                  <div class="packet-log-empty">Menunggu paket... klik chip eksperimen di Task 2 atau ketik <code>scan 10.10.2.50</code>.</div>
                </div>
              </div>
              <div class="terminal-shell-wrap" id="terminal-host"></div>
            </div>

            <div class="lab-view-hardware hidden" id="view-hardware-room"></div>
            <div class="lab-view-miniapp hidden" id="view-osint"></div>
            <div class="lab-view-miniapp hidden" id="view-agent"></div>
            <div class="lab-view-miniapp hidden" id="view-vsite"></div>
            <div class="lab-view-builder hidden" id="view-builder"></div>

            <div class="lab-bottom-dock" id="lab-bottom-dock" role="tablist" aria-label="Tab Situs Interaktif Aktif"></div>
          </section>
        </main>
      </div>

      <div id="echo-float-slot"></div>
    </section>

    <section class="page-view hidden" id="view-practice"></section>
    <section class="page-view hidden" id="view-lab3d-solo"></section>
    <section class="page-view hidden" id="view-profile"></section>

    <div class="glossary-popover hidden" id="glossary-popover" role="dialog" aria-label="Glosarium"></div>
  `;

  const topoEl = root.querySelector("#topology-canvas") as HTMLElement;
  const logEl = root.querySelector("#packet-log") as HTMLElement;
  const termEl = root.querySelector("#terminal-host") as HTMLElement;
  const hwRoomEl = root.querySelector("#view-hardware-room") as HTMLElement;
  const hwSoloEl = root.querySelector("#view-lab3d-solo") as HTMLElement;
  const builderEl = root.querySelector("#view-builder") as HTMLElement;

  rt.topology = new TopologyVisualizer(topoEl, logEl);
  rt.topology.update(rt.state.network);

  rt.terminal = new LabTerminal(termEl, rt.bridge.autocompleteCommands(), (line) => {
    const out = rt.bridge.execCommand(line);
    rt.lastCmd = line;
    rt.lastOut = out.stdout;
    rt.bridge.recordActivity(toLocalIsoDate());
    rt.state = rt.bridge.getState();
    rt.topology?.update(rt.state.network);
    if (out.packets.length > 0) {
      rt.topology?.animatePackets(out.packets);
    }
    if (out.flag_unlocked) {
      sfx.playSnap();
      rt.roomState.flagFeedback = { ok: true, text: `Flag diterima via terminal! +${out.xp_gained} XP` };
      saveProgress(rt);
    } else {
      saveProgress(rt);
    }
    refreshActiveViews(root, rt);
    return out;
  });

  const handleInstall = (scId: string, slotId: string, partId: string) => {
    const res = rt.bridge.installHardwarePart(scId, slotId, partId);
    rt.bridge.recordActivity(toLocalIsoDate());
    rt.state = rt.bridge.getState();
    saveProgress(rt);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    updateHeaderStats(rt);
    return res;
  };

  const handlePowerOn = (scId: string) => {
    const res = rt.bridge.powerOnHardware(scId);
    rt.bridge.recordActivity(toLocalIsoDate());
    rt.state = rt.bridge.getState();
    if (res.unlocked_flag) {
      rt.roomState.flagFeedback = { ok: true, text: `Cold Boot Selesai! ${res.unlocked_flag} otomatis tercatat!` };
    }
    saveProgress(rt);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    refreshActiveViews(root, rt);
    return res;
  };

  rt.hardwareLabRoom = new Hardware3DLab(hwRoomEl, handleInstall, handlePowerOn);
  rt.hardwareLabSolo = new Hardware3DLab(hwSoloEl, handleInstall, handlePowerOn);
  rt.hardwareLabRoom.update(rt.state.hardware_scenarios);
  rt.hardwareLabSolo.update(rt.state.hardware_scenarios);

  rt.customBuilder = new CustomLabBuilder(
    builderEl,
    (cfg) => {
      const res = rt.bridge.applyCustomLab(cfg);
      rt.state = rt.bridge.getState();
      rt.topology?.update(rt.state.network);
      if (res.ok) {
        openOrSwitchRightTab(root, rt, "terminal");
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

  initDraggableSplit(root, rt);

  root.querySelector("#brand-home")?.addEventListener("click", (ev) => {
    ev.preventDefault();
    switchAppView(root, rt, "dashboard");
  });

  root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = (btn.dataset.nav as AppView) ?? "dashboard";
      switchAppView(root, rt, target);
    });
  });

  root.querySelector("#btn-theme")?.addEventListener("click", (ev) => {
    const dark = document.documentElement.classList.toggle("theme-dark");
    safeStorageSet(STORAGE_THEME, dark ? "dark" : "paper");
    (ev.currentTarget as HTMLButtonElement).textContent = dark ? "PAPER" : "DARK";
  });

  root.querySelector("#btn-reset")?.addEventListener("click", () => {
    rt.bridge.resetLab();
    rt.state = rt.bridge.getState();
    rt.topology?.update(rt.state.network);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    logEl.innerHTML = `<div class="packet-log-empty">Lab di-reset bersih! XP, Streak &amp; Flag kamu tetap tersimpan aman.</div>`;
    refreshActiveViews(root, rt);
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
  root.querySelector("#btn-import")?.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const fb = rt.bridge.importProgress(text);
    rt.state = rt.bridge.getState();
    rt.roomState.flagFeedback = { ok: fb.ok, text: fb.message };
    if (fb.ok) saveProgress(rt);
    refreshActiveViews(root, rt);
    fileInput.value = "";
  });

  root.querySelectorAll<HTMLButtonElement>(".lab-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = (btn.dataset.rtab as RightLabTab) ?? "terminal";
      openOrSwitchRightTab(root, rt, target);
    });
  });

  root.querySelector("#btn-lab-full")?.addEventListener("click", () => {
    rt.labFullscreen = !rt.labFullscreen;
    const sv = root.querySelector("#split-view") as HTMLElement;
    sv.classList.toggle("lab-fullscreen", rt.labFullscreen);
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLabRoom?.resize();
    }, 40);
  });

  root.querySelectorAll<HTMLButtonElement>(".mob-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pane = (btn.dataset.mob as "learn" | "lab") ?? "learn";
      switchMobilePane(root, rt, pane);
    });
  });

  document.addEventListener("click", (ev) => {
    const pop = document.getElementById("glossary-popover");
    if (!pop || pop.classList.contains("hidden")) return;
    if (!pop.contains(ev.target as Node)) {
      pop.classList.add("hidden");
    }
  });

  switchAppView(root, rt, "dashboard");
}

function getTabMeta(tab: RightLabTab): DockTabItem {
  switch (tab) {
    case "terminal":
      return { id: "terminal", icon: "💻", label: "Topologi 2D + Terminal", closable: false };
    case "hardware":
      return { id: "hardware", icon: "⚙", label: "Lab 3D Cold Boot", closable: true };
    case "osint":
      return { id: "osint", icon: "🔎", label: "SiberScan / CVE", closable: true };
    case "agent":
      return { id: "agent", icon: "🤖", label: "AI Agent + Inspector", closable: true };
    case "builder":
      return { id: "builder", icon: "🛠", label: "Custom Builder", closable: true };
    default: {
      const m = getViewSiteMeta(tab);
      return { id: tab, icon: m.icon, label: m.label, closable: true };
    }
  }
}

function openOrSwitchRightTab(root: HTMLElement, rt: AppRuntime, tab: RightLabTab): void {
  rt.splitVisible = true;
  if (!rt.dockTabs.some((t) => t.id === tab)) {
    rt.dockTabs.push(getTabMeta(tab));
  }
  rt.activeRightTab = tab;

  const sv = root.querySelector("#split-view") as HTMLElement;
  sv.classList.remove("split-collapsed");

  root.querySelectorAll<HTMLButtonElement>(".lab-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.rtab === tab);
  });

  const isViewSite = tab.startsWith("site-");
  root.querySelector("#view-terminal")?.classList.toggle("hidden", tab !== "terminal");
  root.querySelector("#view-hardware-room")?.classList.toggle("hidden", tab !== "hardware");
  root.querySelector("#view-osint")?.classList.toggle("hidden", tab !== "osint");
  root.querySelector("#view-agent")?.classList.toggle("hidden", tab !== "agent");
  root.querySelector("#view-vsite")?.classList.toggle("hidden", !isViewSite);
  root.querySelector("#view-builder")?.classList.toggle("hidden", tab !== "builder");

  renderBottomDock(root, rt);

  if (tab === "terminal") {
    window.setTimeout(() => rt.terminal?.fit(), 30);
  } else if (tab === "hardware") {
    window.setTimeout(() => rt.hardwareLabRoom?.resize(), 40);
  } else if (tab === "osint" || tab === "agent" || isViewSite) {
    refreshMiniApps(root, rt);
  }
}

function renderBottomDock(root: HTMLElement, rt: AppRuntime): void {
  const dock = root.querySelector("#lab-bottom-dock") as HTMLElement | null;
  if (!dock) return;

  dock.innerHTML = `
    <button type="button" class="dock-exit-btn" id="btn-dock-collapse" title="Sembunyikan Split View (bisa dibuka lagi di header)">—</button>
    <div class="dock-tab-list">
      ${rt.dockTabs
        .map(
          (t) => `
          <div class="dock-tab-pill ${t.id === rt.activeRightTab ? "active" : ""}" data-dock-tab="${t.id}">
            <span>${t.icon} ${escapeHtml(t.label)}</span>
            ${t.closable ? `<button type="button" class="dock-tab-close" data-dock-close="${t.id}" title="Tutup tab">×</button>` : ""}
          </div>`
        )
        .join("")}
    </div>
  `;

  dock.querySelector("#btn-dock-collapse")?.addEventListener("click", () => {
    toggleSplitView(root, rt);
  });

  dock.querySelectorAll<HTMLElement>("[data-dock-tab]").forEach((el) => {
    el.addEventListener("click", (ev) => {
      if ((ev.target as HTMLElement).closest("[data-dock-close]")) return;
      const id = el.dataset.dockTab as RightLabTab;
      if (id) openOrSwitchRightTab(root, rt, id);
    });
  });

  dock.querySelectorAll<HTMLButtonElement>("[data-dock-close]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.dockClose as RightLabTab;
      rt.dockTabs = rt.dockTabs.filter((t) => t.id !== id);
      if (rt.activeRightTab === id) {
        const next = rt.dockTabs[rt.dockTabs.length - 1]?.id ?? "terminal";
        openOrSwitchRightTab(root, rt, next);
      } else {
        renderBottomDock(root, rt);
      }
    });
  });
}

function toggleSplitView(root: HTMLElement, rt: AppRuntime): void {
  rt.splitVisible = !rt.splitVisible;
  const sv = root.querySelector("#split-view") as HTMLElement;
  sv.classList.toggle("split-collapsed", !rt.splitVisible);
  refreshActiveViews(root, rt);
  if (rt.splitVisible) {
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLabRoom?.resize();
    }, 40);
  }
}

function submitFlagGlobal(root: HTMLElement, rt: AppRuntime, flag: string): SimpleFeedback {
  const fb = rt.bridge.submitFlag(flag);
  rt.bridge.recordActivity(toLocalIsoDate());
  rt.state = rt.bridge.getState();
  if (fb.ok) saveProgress(rt);
  updateHeaderStats(rt);
  if (rt.activeView === "learn") {
    refreshMiniApps(root, rt);
  }
  return fb;
}

function initDraggableSplit(root: HTMLElement, rt: AppRuntime): void {
  const split = root.querySelector("#split-view") as HTMLElement;
  const resizer = root.querySelector("#split-resizer") as HTMLElement;
  let dragging = false;

  resizer.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    dragging = true;
    resizer.classList.add("active");
  });

  window.addEventListener("pointermove", (ev) => {
    if (!dragging || window.innerWidth <= 860 || !rt.splitVisible) return;
    const rect = split.getBoundingClientRect();
    const pct = Math.max(30, Math.min(68, ((ev.clientX - rect.left) / rect.width) * 100));
    rt.splitPct = pct;
    split.style.gridTemplateColumns = `${pct}% 6px ${100 - pct}%`;
  });

  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove("active");
    rt.terminal?.fit();
    rt.hardwareLabRoom?.resize();
  });
}

function switchAppView(root: HTMLElement, rt: AppRuntime, view: AppView): void {
  rt.activeView = view;
  root.querySelectorAll<HTMLButtonElement>("[data-nav]").forEach((b) => {
    b.classList.toggle("active", b.dataset.nav === view);
  });

  root.querySelector("#view-dashboard")?.classList.toggle("hidden", view !== "dashboard");
  root.querySelector("#view-learnhub")?.classList.toggle("hidden", view !== "learnhub");
  root.querySelector("#view-learn-wrap")?.classList.toggle("hidden", view !== "learn");
  root.querySelector("#view-practice")?.classList.toggle("hidden", view !== "practice");
  root.querySelector("#view-lab3d-solo")?.classList.toggle("hidden", view !== "lab3d");
  root.querySelector("#view-profile")?.classList.toggle("hidden", view !== "profile");

  document.getElementById("glossary-popover")?.classList.add("hidden");

  refreshActiveViews(root, rt);

  if (view === "learn") {
    renderBottomDock(root, rt);
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLabRoom?.resize();
    }, 40);
  } else if (view === "lab3d") {
    window.setTimeout(() => rt.hardwareLabSolo?.resize(), 40);
  }
}

function switchMobilePane(root: HTMLElement, rt: AppRuntime, pane: "learn" | "lab"): void {
  rt.activeMobilePane = pane;
  root.querySelectorAll<HTMLButtonElement>(".mob-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mob === pane);
  });
  root.querySelector("#split-view")?.setAttribute("data-mobile-pane", pane);
  if (pane === "lab") {
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLabRoom?.resize();
    }, 40);
  }
}

function openModuleInRoom(
  root: HTMLElement,
  rt: AppRuntime,
  moduleId: string,
  autoCmd?: string
): void {
  const mod = rt.state.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  rt.activeModuleId = mod.id;
  rt.roomState.openTask = 1;
  rt.roomState.flagFeedback = null;
  safeStorageSet(STORAGE_MODULE, mod.id);
  switchAppView(root, rt, "learn");
  if (autoCmd) {
    openOrSwitchRightTab(root, rt, "terminal");
    window.setTimeout(() => rt.terminal?.runProgrammatic(autoCmd), 60);
  } else if (mod.number === 11) {
    openOrSwitchRightTab(root, rt, "hardware");
  } else if (mod.number === 19) {
    openOrSwitchRightTab(root, rt, "builder");
  } else {
    openOrSwitchRightTab(root, rt, "terminal");
  }
  const learnEl = document.getElementById("pane-learn");
  if (learnEl) learnEl.scrollTop = 0;
}

function openRoomMiniApp(root: HTMLElement, rt: AppRuntime, tab: RightLabTab): void {
  if (tab === "agent") {
    rt.activeModuleId = "modul-20";
  } else if (tab === "osint" && rt.activeModuleId !== "modul-6" && rt.activeModuleId !== "modul-16") {
    rt.activeModuleId = "modul-6";
  }
  switchAppView(root, rt, "learn");
  openOrSwitchRightTab(root, rt, tab);
  if (window.innerWidth <= 860) switchMobilePane(root, rt, "lab");
}

function refreshMiniApps(root: HTMLElement, rt: AppRuntime): void {
  const osintEl = root.querySelector("#view-osint") as HTMLElement | null;
  const agentEl = root.querySelector("#view-agent") as HTMLElement | null;
  const vsiteEl = root.querySelector("#view-vsite") as HTMLElement | null;

  if (osintEl && rt.activeRightTab === "osint") {
    renderOsintMiniApp(
      osintEl,
      rt.state,
      rt.osintUi,
      (flag) => submitFlagGlobal(root, rt, flag),
      () => refreshMiniApps(root, rt)
    );
  }
  if (agentEl && rt.activeRightTab === "agent") {
    renderAgentSandboxMiniApp(
      agentEl,
      rt.state,
      rt.agentUi,
      rt.bridge,
      (unlockedFlag) => {
        rt.bridge.recordActivity(toLocalIsoDate());
        rt.state = rt.bridge.getState();
        if (unlockedFlag) {
          rt.roomState.flagFeedback = {
            ok: true,
            text: `Agentic AI Guardrail teruji! ${unlockedFlag} otomatis tercatat (+160 XP)!`
          };
        }
        saveProgress(rt);
        updateHeaderStats(rt);
        refreshMiniApps(root, rt);
      },
      () => refreshMiniApps(root, rt)
    );
  }
  if (vsiteEl && rt.activeRightTab.startsWith("site-")) {
    renderInteractiveViewSite(
      vsiteEl,
      rt.activeRightTab as ViewSiteKind,
      rt.state,
      rt.viewSitesUi,
      rt.bridge,
      (unlockedFlag) => {
        rt.bridge.recordActivity(toLocalIsoDate());
        rt.state = rt.bridge.getState();
        if (unlockedFlag) {
          rt.roomState.flagFeedback = {
            ok: true,
            text: `View Site Selesai! ${unlockedFlag} otomatis tercatat!`
          };
        }
        saveProgress(rt);
        updateHeaderStats(rt);
      },
      (flag) => submitFlagGlobal(root, rt, flag),
      () => refreshMiniApps(root, rt)
    );
  }
}

function refreshActiveViews(root: HTMLElement, rt: AppRuntime): void {
  updateHeaderStats(rt);

  if (rt.activeView === "dashboard") {
    const dashEl = root.querySelector("#view-dashboard") as HTMLElement;
    renderDashboardView(
      dashEl,
      rt.state,
      rt.activeModuleId,
      rt.dashboardUi,
      {
        onOpenModule: (id) => openModuleInRoom(root, rt, id),
        onOpenLab3D: (scId) => {
          switchAppView(root, rt, "lab3d");
          if (scId) rt.hardwareLabSolo?.setActiveScenario(scId);
        },
        onOpenProfile: () => switchAppView(root, rt, "profile"),
        onToggleBookmark: (id) => {
          rt.bridge.toggleBookmark(id);
          rt.state = rt.bridge.getState();
          saveProgress(rt);
          refreshActiveViews(root, rt);
        },
        onCompleteRecap: (tier, score) => {
          const fb = rt.bridge.completeRecap(tier, score);
          rt.bridge.recordActivity(toLocalIsoDate());
          rt.state = rt.bridge.getState();
          if (fb.ok) saveProgress(rt);
          updateHeaderStats(rt);
          return fb;
        }
      },
      () => refreshActiveViews(root, rt)
    );
  } else if (rt.activeView === "learnhub") {
    const hubEl = root.querySelector("#view-learnhub") as HTMLElement;
    renderLearnHubView(hubEl, rt.state, rt.learnHubUi, {
      onOpenModule: (id, cmd) => openModuleInRoom(root, rt, id, cmd),
      onOpenPractice: (arena) => {
        rt.practiceUi.arena = arena;
        switchAppView(root, rt, "practice");
      },
      onOpenAiSandbox: () => openRoomMiniApp(root, rt, "agent"),
      onOpenOsintMiniApp: () => openRoomMiniApp(root, rt, "osint"),
      onLaunchNetworkLab: (networkId) => {
        const res = rt.bridge.launchNetworkLab(networkId);
        rt.bridge.recordActivity(toLocalIsoDate());
        rt.state = rt.bridge.getState();
        rt.topology?.update(rt.state.network);
        rt.activeModuleId = "modul-18";
        rt.roomState.openTask = 2;
        rt.roomState.flagFeedback = { ok: res.ok, text: res.message };
        saveProgress(rt);
        switchAppView(root, rt, "learn");
        openOrSwitchRightTab(root, rt, "terminal");
        if (window.innerWidth <= 860) switchMobilePane(root, rt, "lab");
        window.setTimeout(() => rt.terminal?.runProgrammatic("scan"), 70);
      },
      onUiChange: () => refreshActiveViews(root, rt)
    });
  } else if (rt.activeView === "practice") {
    const pracEl = root.querySelector("#view-practice") as HTMLElement;
    renderPracticeHubView(pracEl, rt.state, rt.practiceUi, {
      onSubmitFlag: (flag) => submitFlagGlobal(root, rt, flag),
      onLaunchChallengeTerminal: (cmd) => openModuleInRoom(root, rt, "modul-17", cmd),
      onOpenOsintMiniApp: () => openRoomMiniApp(root, rt, "osint"),
      onOpenAiSandbox: () => openRoomMiniApp(root, rt, "agent"),
      onUiChange: () => refreshActiveViews(root, rt)
    });
  } else if (rt.activeView === "learn") {
    const learnEl = root.querySelector("#pane-learn") as HTMLElement;
    const echoDock = root.querySelector("#echo-dock-col") as HTMLElement;
    const echoFloat = root.querySelector("#echo-float-slot") as HTMLElement;
    const shell3 = root.querySelector("#room-3col-shell") as HTMLElement;
    shell3.classList.toggle("echo-docked", rt.echoUi.mode === "docked");

    renderEchoTutor(
      echoDock,
      echoFloat,
      rt.echoUi,
      rt.activeModuleId,
      rt.lastCmd,
      rt.lastOut,
      rt.bridge,
      {
        onOpenViewSite: (site) => {
          openOrSwitchRightTab(root, rt, site);
          if (window.innerWidth <= 860) switchMobilePane(root, rt, "lab");
        },
        onRunCommand: (cmd) => {
          openOrSwitchRightTab(root, rt, "terminal");
          rt.terminal?.runProgrammatic(cmd);
        },
        onUiChange: () => {
          refreshActiveViews(root, rt);
          window.setTimeout(() => {
            rt.terminal?.fit();
            rt.hardwareLabRoom?.resize();
          }, 40);
        }
      }
    );

    renderLearnRoomPane(learnEl, rt.state, rt.activeModuleId, rt.roomState, rt.splitVisible, {
      onBackToDashboard: () => switchAppView(root, rt, "dashboard"),
      onSelectModule: (id) => openModuleInRoom(root, rt, id),
      onToggleBookmark: (id) => {
        rt.bridge.toggleBookmark(id);
        rt.state = rt.bridge.getState();
        saveProgress(rt);
        refreshActiveViews(root, rt);
      },
      onMarkTask1Done: (id) => {
        sfx.playClick();
        rt.bridge.markTaskComplete(`${id}:t1`, toLocalIsoDate());
        rt.state = rt.bridge.getState();
        saveProgress(rt);
        refreshActiveViews(root, rt);
      },
      onRunExperiment: (id, cmd) => {
        rt.bridge.markTaskComplete(`${id}:t2`, toLocalIsoDate());
        rt.state = rt.bridge.getState();
        saveProgress(rt);
        openOrSwitchRightTab(root, rt, "terminal");
        if (window.innerWidth <= 860) switchMobilePane(root, rt, "lab");
        rt.terminal?.runProgrammatic(cmd);
      },
      onAnswerQuiz: (qid, oidx) => {
        const fb = rt.bridge.answerQuiz(qid, oidx);
        rt.bridge.recordActivity(toLocalIsoDate());
        rt.state = rt.bridge.getState();
        rt.roomState.quizFeedback[qid] = {
          ok: fb.ok,
          text: fb.xp_gained > 0 ? `${fb.message} (+${fb.xp_gained} XP)` : fb.message
        };
        if (fb.ok) {
          sfx.playSnap();
          saveProgress(rt);
        } else {
          sfx.playError();
        }
        refreshActiveViews(root, rt);
      },
      onAnswerGuided: (qid, answer) => {
        const fb = rt.bridge.answerGuidedQuestion(qid, answer);
        rt.bridge.recordActivity(toLocalIsoDate());
        rt.state = rt.bridge.getState();
        if (fb.ok) {
          sfx.playSnap();
          saveProgress(rt);
        } else {
          sfx.playError();
        }
        updateHeaderStats(rt);
        return fb;
      },
      onSubmitFlag: (flag) => {
        const fb = submitFlagGlobal(root, rt, flag);
        rt.roomState.flagFeedback = { ok: fb.ok, text: fb.message };
        if (fb.ok) sfx.playPowerBoot();
        else sfx.playError();
        refreshActiveViews(root, rt);
      },
      onOpenEchoTutor: () => {
        sfx.playClick();
        rt.echoUi.mode = rt.echoUi.mode === "docked" ? "minimized" : "docked";
        refreshActiveViews(root, rt);
        window.setTimeout(() => {
          rt.terminal?.fit();
          rt.hardwareLabRoom?.resize();
        }, 40);
      },
      onOpenLab3D: (scId) => {
        openOrSwitchRightTab(root, rt, "hardware");
        if (scId) rt.hardwareLabRoom?.setActiveScenario(scId);
      },
      onOpenViewSite: (site) => {
        sfx.playClick();
        openOrSwitchRightTab(root, rt, site);
        if (window.innerWidth <= 860) switchMobilePane(root, rt, "lab");
      },
      onOpenOsintMiniApp: () => openOrSwitchRightTab(root, rt, "osint"),
      onOpenAiSandbox: () => openOrSwitchRightTab(root, rt, "agent"),
      onOpenBuilder: () => openOrSwitchRightTab(root, rt, "builder"),
      onToggleSplitView: () => toggleSplitView(root, rt),
      onOpenGlossaryTerm: (entry, anchor) => showGlossaryPopover(entry, anchor),
      onUiRefresh: () => refreshActiveViews(root, rt)
    });
    refreshMiniApps(root, rt);
    renderBottomDock(root, rt);
  } else if (rt.activeView === "profile") {
    const profEl = root.querySelector("#view-profile") as HTMLElement;
    renderProfileView(profEl, rt.state, {
      onRename: (name) => {
        rt.bridge.setLearnerName(name);
        rt.state = rt.bridge.getState();
        saveProgress(rt);
        refreshActiveViews(root, rt);
      },
      onResetAllProgress: () => {
        rt.bridge.resetProgressAll();
        rt.bridge.resetLab();
        rt.state = rt.bridge.getState();
        saveProgress(rt);
        rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
        rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
        refreshActiveViews(root, rt);
      },
      onBackToDashboard: () => switchAppView(root, rt, "dashboard")
    });
  }
}

function showGlossaryPopover(entry: GlossaryEntry, anchor: HTMLElement): void {
  const pop = document.getElementById("glossary-popover");
  if (!pop) return;
  sfx.playClick();
  pop.innerHTML = `
    <div class="gp-head">
      <span class="gp-tag">GLOSARIUM SIBERPRESS</span>
      <button type="button" class="gp-close" id="gp-close">✕</button>
    </div>
    <h4>${escapeHtml(entry.title)}</h4>
    <p>${escapeHtml(entry.summary)}</p>
    <div class="gp-analogy"><strong>Analogi:</strong> ${escapeHtml(entry.analogy)}</div>
  `;
  pop.classList.remove("hidden");

  const rect = anchor.getBoundingClientRect();
  const top = Math.min(window.innerHeight - 220, rect.bottom + 8);
  const left = Math.max(12, Math.min(window.innerWidth - 340, rect.left));
  pop.style.top = `${Math.max(66, top)}px`;
  pop.style.left = `${left}px`;

  pop.querySelector("#gp-close")?.addEventListener("click", () => {
    pop.classList.add("hidden");
  });
}

function updateHeaderStats(rt: AppRuntime): void {
  const badge = document.getElementById("xp-badge");
  const streakEl = document.getElementById("streak-pill");
  const totalFlags =
    rt.state.modules.reduce((acc, m) => acc + m.flags.length, 0) + BONUS_FLAGS_COUNT;
  const rank = getRankTitle(rt.state.progress.xp);
  if (badge) {
    badge.textContent = `${rt.state.progress.xp} XP · ${rt.state.progress.solved_flags.length}/${totalFlags} FLAG`;
    badge.title = `Peringkat: ${rank} (Auto-Save aktif)`;
  }
  if (streakEl) {
    const streak = computeStreakDays(rt.state.progress.activity_dates);
    streakEl.textContent = `🔥 ${streak} Hari`;
  }
}

function saveProgress(rt: AppRuntime): void {
  safeStorageSet(STORAGE_PROGRESS, rt.bridge.exportProgress());
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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
    // Ignore private mode / quota errors
  }
}

void bootstrap();
