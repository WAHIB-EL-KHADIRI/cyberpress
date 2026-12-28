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
import { getLang, setLang, t, type Lang } from "./i18n";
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

const STORAGE_PROGRESS = "cyberpress_progress_v1";
const LEGACY_STORAGE_PROGRESS = "siberpress_progress_v1";
const STORAGE_MODULE = "cyberpress_module_v1";
const LEGACY_STORAGE_MODULE = "siberpress_module_v1";
const STORAGE_THEME = "cyberpress_theme_v1";
const LEGACY_STORAGE_THEME = "siberpress_theme_v1";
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
  settingsOpen: boolean;
  settingsWipeConfirm: boolean;
  settingsNotice: string | null;
  streakPopoverOpen: boolean;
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

  setLang(getLang());

  root.innerHTML = `
    <div class="boot-screen">
      <div class="wordmark">Cyber<em>Press</em> <span class="ver-pill">v4.2</span></div>
      <p class="boot-sub">${t(
        "Loading Rust WASM simulation engine, Cold Boot 3D Lab (7+3), 6 View Sites &amp; Echo Mentor...",
        "Memuat otak Rust WASM, Lab 3D Cold Boot (7+3), 6 View Sites &amp; Echo Mentor..."
      )}</p>
    </div>
  `;

  try {
    const bridge = await LabBridge.create();
    const savedProgress =
      safeStorageGet(STORAGE_PROGRESS) ?? safeStorageGet(LEGACY_STORAGE_PROGRESS);
    if (savedProgress) {
      bridge.importProgress(savedProgress);
    }

    const savedTheme = safeStorageGet(STORAGE_THEME) ?? safeStorageGet(LEGACY_STORAGE_THEME);
    if (savedTheme === "dark") {
      document.documentElement.classList.add("theme-dark");
    }

    const state = bridge.getState();
    const savedMod = safeStorageGet(STORAGE_MODULE) ?? safeStorageGet(LEGACY_STORAGE_MODULE);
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
      dockTabs: [getTabMeta("terminal")],
      splitVisible: true,
      activeMobilePane: "learn",
      splitPct: 46,
      labFullscreen: false,
      settingsOpen: false,
      settingsWipeConfirm: false,
      settingsNotice: null,
      streakPopoverOpen: false,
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
        careerQuizAnswer: null,
        careerQuizPick: null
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
        <div class="wordmark">Cyber<em>Press</em></div>
        <p class="boot-err">${t("Failed to initialize Rust WASM:", "Gagal menginisialisasi Rust WASM:")} ${escapeHtml(String(err))}</p>
      </div>
    `;
  }
}

function mountApp(root: HTMLElement, rt: AppRuntime): void {
  root.innerHTML = `
    <header class="masthead">
      <div class="masthead-left">
        <a class="wordmark" href="#dashboard" id="brand-home">Cyber<em>Press</em></a>
        <nav class="top-nav" aria-label="Primary Navigation">
          <button type="button" class="nav-link active" data-nav="dashboard" id="nav-dashboard">Dashboard</button>
          <button type="button" class="nav-link" data-nav="learnhub" id="nav-learnhub">Learn</button>
          <button type="button" class="nav-link" data-nav="learn" id="nav-learn">${t("Learn Room", "Ruang Belajar")}</button>
          <button type="button" class="nav-link" data-nav="practice" id="nav-practice">Practice</button>
          <button type="button" class="nav-link" data-nav="lab3d" id="nav-lab3d">${t("3D Lab", "Lab 3D")}</button>
          <button type="button" class="nav-link" data-nav="profile" id="nav-profile">${t("Profile", "Profil")}</button>
        </nav>
      </div>
      <div class="masthead-right">
        <button type="button" class="streak-pill" id="streak-pill" title="${t("View 7-day learning streak & freezes", "Lihat streak belajar 7 hari & freeze")}">🔥 0d</button>
        <button type="button" class="xp-badge" id="xp-badge" title="${t("Open Profile & Skill Radar", "Buka Profil & Skill Radar")}">0 XP · 0/43 FLAG</button>
        <button type="button" class="btn-outline settings-trigger" id="btn-settings" title="${t("Language, Theme, Audio & Data Settings", "Bahasa, Tema, Audio & Pengaturan Data")}">⚙ ${t("Settings", "Pengaturan")}</button>
        <input type="file" id="file-import" accept=".json" hidden />
      </div>
    </header>

    <div class="streak-popover hidden" id="streak-popover" role="dialog" aria-label="Streak Details"></div>
    <div id="settings-modal-slot"></div>

    <section class="page-view" id="view-dashboard"></section>
    <section class="page-view hidden" id="view-learnhub"></section>

    <section class="page-view hidden" id="view-learn-wrap">
      <div class="mobile-switcher">
        <button type="button" class="mob-tab active" data-mob="learn" id="mob-tab-learn">${t("Lesson & Tasks", "Materi & Task")}</button>
        <button type="button" class="mob-tab" data-mob="lab" id="mob-tab-lab">${t("Terminal & View Site", "Terminal & View Site")}</button>
      </div>

      <div class="room-3col-shell" id="room-3col-shell">
        <aside class="echo-dock-col hidden" id="echo-dock-col"></aside>

        <main class="split-view" id="split-view" data-mobile-pane="learn">
          <section class="pane-learn" id="pane-learn"></section>

          <div class="split-resizer" id="split-resizer" title="${t("Drag left/right to resize panes", "Geser kiri/kanan untuk ubah lebar panel")}"></div>

          <section class="pane-lab" id="pane-lab">
            <div class="lab-topbar">
              <button type="button" class="lab-scroll-btn" id="btn-tabs-left" title="${t("Scroll tabs left", "Geser tab ke kiri")}" aria-label="Scroll tabs left">‹</button>
              <div class="lab-tabs" id="lab-tabs">
                <button type="button" class="lab-tab active" data-rtab="terminal">💻 TERMINAL</button>
                <button type="button" class="lab-tab" data-rtab="site-dns">🌐 DNS</button>
                <button type="button" class="lab-tab" data-rtab="site-http">🌍 HTTP</button>
                <button type="button" class="lab-tab" data-rtab="site-lan">📡 LAN</button>
                <button type="button" class="lab-tab" data-rtab="site-forensics" id="rtab-forensics">🧪 ${t("FORENSICS", "FORENSIK")}</button>
                <button type="button" class="lab-tab" data-rtab="site-phishing">🔍 PHISHING</button>
                <button type="button" class="lab-tab" data-rtab="site-crypto" id="rtab-crypto">🔐 ${t("CRYPTO/CODE", "KRIPTO/CODE")}</button>
                <button type="button" class="lab-tab" data-rtab="hardware">⚙ 3D</button>
                <button type="button" class="lab-tab" data-rtab="osint">🔎 OSINT</button>
                <button type="button" class="lab-tab" data-rtab="agent">🤖 AI</button>
                <button type="button" class="lab-tab" data-rtab="builder">🛠 BUILDER</button>
              </div>
              <button type="button" class="lab-scroll-btn" id="btn-tabs-right" title="${t("Scroll tabs right", "Geser tab ke kanan")}" aria-label="Scroll tabs right">›</button>
              <div class="lab-topbar-right">
                <button type="button" class="btn-mini" id="btn-lab-full" title="${t("Toggle Lab Fullscreen", "Perbesar panel lab layar penuh")}">⛶</button>
              </div>
            </div>

            <div class="lab-view-terminal" id="view-terminal">
              <div class="topology-wrap">
                <div id="topology-canvas"></div>
                <div class="packet-log" id="packet-log">
                  <div class="packet-log-empty">${t(
                    "Waiting for packets... click any experiment chip in Task 2, click a topology node, or type <code>scan 10.10.2.50</code>.",
                    "Menunggu paket... klik chip eksperimen di Task 2, klik node topologi, atau ketik <code>scan 10.10.2.50</code>."
                  )}</div>
                </div>
              </div>
              <div class="terminal-shell-wrap" id="terminal-host"></div>
            </div>

            <div class="lab-view-hardware hidden" id="view-hardware-room"></div>
            <div class="lab-view-miniapp hidden" id="view-osint"></div>
            <div class="lab-view-miniapp hidden" id="view-agent"></div>
            <div class="lab-view-miniapp hidden" id="view-vsite"></div>
            <div class="lab-view-builder hidden" id="view-builder"></div>

            <div class="lab-bottom-dock" id="lab-bottom-dock" role="tablist" aria-label="Active Interactive Lab Tabs"></div>
          </section>
        </main>
      </div>

      <div id="echo-float-slot"></div>
    </section>

    <section class="page-view hidden" id="view-practice"></section>
    <section class="page-view hidden" id="view-lab3d-solo"></section>
    <section class="page-view hidden" id="view-profile"></section>

    <div class="glossary-popover hidden" id="glossary-popover" role="dialog" aria-label="Glossary"></div>
  `;

  const topoEl = root.querySelector("#topology-canvas") as HTMLElement;
  const logEl = root.querySelector("#packet-log") as HTMLElement;
  const termEl = root.querySelector("#terminal-host") as HTMLElement;
  const hwRoomEl = root.querySelector("#view-hardware-room") as HTMLElement;
  const hwSoloEl = root.querySelector("#view-lab3d-solo") as HTMLElement;
  const builderEl = root.querySelector("#view-builder") as HTMLElement;

  rt.topology = new TopologyVisualizer(topoEl, logEl, (node) => {
    sfx.playClick();
    const cmd = node.role === "firewall" ? "ufw status" : node.role === "server" ? `scan ${node.ip}` : `ping ${node.ip}`;
    rt.terminal?.runProgrammatic(cmd);
  });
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
      rt.roomState.flagFeedback = {
        ok: true,
        text: `${t("Flag unlocked via terminal!", "Flag diterima via terminal!")} +${out.xp_gained} XP`
      };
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
      rt.roomState.flagFeedback = {
        ok: true,
        text: `${t("Cold Boot Complete!", "Cold Boot Selesai!")} ${res.unlocked_flag}`
      };
    }
    saveProgress(rt);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    refreshActiveViews(root, rt);
    return res;
  };

  const handleReset3D = (scId: string) => {
    rt.bridge.resetHardwareScenario(scId);
    rt.state = rt.bridge.getState();
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
  };

  rt.hardwareLabRoom = new Hardware3DLab(hwRoomEl, handleInstall, handlePowerOn, handleReset3D);
  rt.hardwareLabSolo = new Hardware3DLab(hwSoloEl, handleInstall, handlePowerOn, handleReset3D);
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

  root.querySelector("#xp-badge")?.addEventListener("click", () => {
    sfx.playClick();
    switchAppView(root, rt, "profile");
  });

  root.querySelector("#streak-pill")?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    sfx.playClick();
    rt.streakPopoverOpen = !rt.streakPopoverOpen;
    renderStreakPopover(root, rt);
  });

  root.querySelector("#btn-settings")?.addEventListener("click", () => {
    sfx.playClick();
    rt.streakPopoverOpen = false;
    renderStreakPopover(root, rt);
    rt.settingsOpen = true;
    rt.settingsWipeConfirm = false;
    rt.settingsNotice = null;
    renderSettingsModal(root, rt);
  });

  const fileInput = root.querySelector("#file-import") as HTMLInputElement;
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const fb = rt.bridge.importProgress(text);
    rt.state = rt.bridge.getState();
    rt.roomState.flagFeedback = { ok: fb.ok, text: fb.message };
    rt.settingsNotice = fb.message;
    if (fb.ok) saveProgress(rt);
    refreshActiveViews(root, rt);
    if (rt.settingsOpen) renderSettingsModal(root, rt);
    fileInput.value = "";
  });

  const labTabsEl = root.querySelector("#lab-tabs") as HTMLElement | null;
  root.querySelector("#btn-tabs-left")?.addEventListener("click", () => {
    labTabsEl?.scrollBy({ left: -180, behavior: "smooth" });
  });
  root.querySelector("#btn-tabs-right")?.addEventListener("click", () => {
    labTabsEl?.scrollBy({ left: 180, behavior: "smooth" });
  });
  labTabsEl?.addEventListener(
    "wheel",
    (ev) => {
      if (Math.abs(ev.deltaY) > 0) {
        ev.preventDefault();
        labTabsEl.scrollLeft += ev.deltaY;
      }
    },
    { passive: false }
  );

  root.querySelectorAll<HTMLButtonElement>(".lab-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = (btn.dataset.rtab as RightLabTab) ?? "terminal";
      openOrSwitchRightTab(root, rt, target);
      btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    });
  });

  root.querySelector("#btn-lab-full")?.addEventListener("click", () => {
    rt.labFullscreen = !rt.labFullscreen;
    const sv = root.querySelector("#split-view") as HTMLElement;
    sv.classList.toggle("lab-fullscreen", rt.labFullscreen);
    if (rt.labFullscreen) {
      sv.style.gridTemplateColumns = "";
    } else if (rt.splitVisible) {
      sv.style.gridTemplateColumns = `${rt.splitPct}% 6px ${100 - rt.splitPct}%`;
    }
    const fullBtn = root.querySelector("#btn-lab-full") as HTMLButtonElement | null;
    if (fullBtn) {
      fullBtn.textContent = rt.labFullscreen ? "⤢" : "⛶";
      fullBtn.title = rt.labFullscreen
        ? t("Exit Fullscreen", "Keluar Layar Penuh")
        : t("Toggle Lab Fullscreen", "Perbesar panel lab layar penuh");
    }
    window.setTimeout(() => {
      rt.terminal?.fit();
      rt.hardwareLabRoom?.resize();
    }, 50);
  });

  root.querySelectorAll<HTMLButtonElement>(".mob-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pane = (btn.dataset.mob as "learn" | "lab") ?? "learn";
      switchMobilePane(root, rt, pane);
    });
  });

  document.addEventListener("click", (ev) => {
    const pop = document.getElementById("glossary-popover");
    if (pop && !pop.classList.contains("hidden") && !pop.contains(ev.target as Node)) {
      pop.classList.add("hidden");
    }
    const sp = document.getElementById("streak-popover");
    const spBtn = document.getElementById("streak-pill");
    if (
      rt.streakPopoverOpen &&
      sp &&
      !sp.contains(ev.target as Node) &&
      spBtn &&
      !spBtn.contains(ev.target as Node)
    ) {
      rt.streakPopoverOpen = false;
      renderStreakPopover(root, rt);
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    if (rt.settingsOpen) {
      rt.settingsOpen = false;
      renderSettingsModal(root, rt);
    }
    if (rt.streakPopoverOpen) {
      rt.streakPopoverOpen = false;
      renderStreakPopover(root, rt);
    }
    document.getElementById("glossary-popover")?.classList.add("hidden");
  });

  switchAppView(root, rt, "dashboard");
}

function applyLanguageLive(root: HTMLElement, rt: AppRuntime, lang: Lang): void {
  setLang(lang);
  rt.bridge.setLanguage(lang);
  rt.state = rt.bridge.getState();

  // Refresh masthead static labels
  const setTxt = (id: string, text: string) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.textContent = text;
  };
  setTxt("nav-learn", t("Learn Room", "Ruang Belajar"));
  setTxt("nav-lab3d", t("3D Lab", "Lab 3D"));
  setTxt("nav-profile", t("Profile", "Profil"));
  setTxt("btn-settings", `⚙ ${t("Settings", "Pengaturan")}`);
  setTxt("mob-tab-learn", t("Lesson & Tasks", "Materi & Task"));
  setTxt("mob-tab-lab", t("Terminal & View Site", "Terminal & View Site"));
  setTxt("rtab-forensics", `🧪 ${t("FORENSICS", "FORENSIK")}`);
  setTxt("rtab-crypto", `🔐 ${t("CRYPTO/CODE", "KRIPTO/CODE")}`);

  // Refresh dock tab labels, 3D labs, builder, and active view
  rt.dockTabs = rt.dockTabs.map((d) => getTabMeta(d.id));
  rt.hardwareLabRoom?.refreshLanguage(rt.state.hardware_scenarios);
  rt.hardwareLabSolo?.refreshLanguage(rt.state.hardware_scenarios);
  rt.customBuilder?.render();
  rt.topology?.update(rt.state.network);

  // Re-run cached View Site results in new language if any exist
  if (rt.viewSitesUi.dnsResult) {
    rt.viewSitesUi.dnsResult = rt.bridge.runDnsSite(rt.viewSitesUi.dnsType, rt.viewSitesUi.dnsSub, "cyberpress.lab");
  }
  if (rt.viewSitesUi.lanResult) {
    rt.viewSitesUi.lanResult = rt.bridge.runLanSite(rt.viewSitesUi.lanMode, rt.viewSitesUi.lanBroken, rt.viewSitesUi.lanTarget);
  }
  if (rt.viewSitesUi.cryptoResult) {
    rt.viewSitesUi.cryptoResult = rt.bridge.runCryptoSite(rt.viewSitesUi.cryptoMode, rt.viewSitesUi.cryptoText, rt.viewSitesUi.cryptoShift);
  }

  refreshActiveViews(root, rt);
  if (rt.settingsOpen) renderSettingsModal(root, rt);
  if (rt.streakPopoverOpen) renderStreakPopover(root, rt);
}

function renderStreakPopover(root: HTMLElement, rt: AppRuntime): void {
  const pop = root.querySelector("#streak-popover") as HTMLElement | null;
  if (!pop) return;
  if (!rt.streakPopoverOpen) {
    pop.classList.add("hidden");
    return;
  }

  const streak = computeStreakDays(rt.state.progress.activity_dates);
  const todayIso = toLocalIsoDate();
  const todayCount = rt.state.progress.activity_dates[todayIso] ?? 0;
  const dayNames = getLang() === "fr" ? ["D", "L", "M", "M", "J", "V", "S"] : getLang() === "en" ? ["S", "M", "T", "W", "T", "F", "S"] : ["M", "S", "S", "R", "K", "J", "S"];

  const strip: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i++) {
    const iso = toLocalIsoDate(d);
    const active = (rt.state.progress.activity_dates[iso] ?? 0) > 0;
    const isToday = iso === todayIso;
    strip.push(`
      <div class="sw-day ${active ? "active" : ""} ${isToday ? "today" : ""}" title="${iso}">
        <span>${dayNames[d.getDay()]}</span>
        <strong>${active ? "🔥" : "·"}</strong>
      </div>`);
    d.setDate(d.getDate() + 1);
  }

  pop.innerHTML = `
    <div class="gp-head">
      <span class="gp-tag">${t("DAILY LEARNING STREAK", "STREAK BELAJAR HARIAN")}</span>
      <button type="button" class="gp-close" id="sp-close">✕</button>
    </div>
    <div class="sp-main-stat">
      <strong>🔥 ${streak} ${t("Day Streak", "Hari Beruntun")}</strong>
      <span class="freeze-chip">❄ ${rt.state.progress.streak_freezes} ${t("Freezes", "Freeze")}</span>
    </div>
    <div class="streak-week-strip">${strip.join("")}</div>
    <p class="sp-note">${t(
      `Today's lab actions: <strong>${todayCount}</strong>. Complete any quiz, terminal command, or 3D step daily to grow your streak!`,
      `Aksi belajar hari ini: <strong>${todayCount}</strong>. Selesaikan 1 kuis, perintah terminal, atau langkah 3D tiap hari untuk menjaga streak!`
    )}</p>
    <button type="button" class="btn-outline" id="sp-open-profile" style="width:100%;">
      ${t("Open Full 16-Week Heatmap →", "Buka Heatmap 16 Minggu →")}
    </button>
  `;
  pop.classList.remove("hidden");

  pop.querySelector("#sp-close")?.addEventListener("click", () => {
    rt.streakPopoverOpen = false;
    renderStreakPopover(root, rt);
  });
  pop.querySelector("#sp-open-profile")?.addEventListener("click", () => {
    rt.streakPopoverOpen = false;
    renderStreakPopover(root, rt);
    switchAppView(root, rt, "profile");
  });
}

function renderSettingsModal(root: HTMLElement, rt: AppRuntime): void {
  const slot = root.querySelector("#settings-modal-slot") as HTMLElement | null;
  if (!slot) return;
  if (!rt.settingsOpen) {
    slot.innerHTML = "";
    return;
  }

  const lang = getLang();
  const isDark = document.documentElement.classList.contains("theme-dark");
  const volPct = Math.round(sfx.volume * 100);

  slot.innerHTML = `
    <div class="st-overlay" id="settings-overlay">
      <div class="settings-modal" role="dialog" aria-label="${t("Settings", "Pengaturan")}">
        <div class="rm-modal-rhead" style="margin-bottom:14px;">
          <span>⚙ ${t("CYBERPRESS SETTINGS · v4.2 OPEN-SOURCE", "PENGATURAN CYBERPRESS · v4.2 OPEN-SOURCE")}</span>
          <button type="button" class="btn-outline" id="set-close">${t("CLOSE ✕", "TUTUP ✕")}</button>
        </div>

        <div class="set-section">
          <div class="set-label">🌐 ${t("Language / Bahasa", "Bahasa / Language")}</div>
          <div class="set-seg">
            <button type="button" class="set-seg-btn ${lang === "en" ? "active" : ""}" data-set-lang="en">
              🇺🇸 English (Default)
            </button>
            <button type="button" class="set-seg-btn ${lang === "id" ? "active" : ""}" data-set-lang="id">
              🇮🇩 Bahasa Indonesia
            </button>
            <button type="button" class="set-seg-btn ${lang === "fr" ? "active" : ""}" data-set-lang="fr">
              🇫🇷 Français
            </button>
          </div>
          <small class="set-help">${t("Changes take effect immediately across all 21 modules, labs, 3D HUD & Echo Mentor without losing progress.", "Perubahan langsung berlaku di seluruh 21 modul, lab, HUD 3D & Echo Mentor tanpa menghapus progres.")}</small>
        </div>

        <div class="set-section">
          <div class="set-label">🎨 ${t("Editorial Theme", "Tema Tampilan Editorial")}</div>
          <div class="set-seg">
            <button type="button" class="set-seg-btn ${!isDark ? "active" : ""}" data-set-theme="paper">
              ☀ ${t("Paper Light", "Paper Terang")}
            </button>
            <button type="button" class="set-seg-btn ${isDark ? "active" : ""}" data-set-theme="dark">
              🌙 ${t("Obsidian Dark", "Obsidian Gelap")}
            </button>
          </div>
        </div>

        <div class="set-section">
          <div class="set-label">🔊 ${t("Audio & Lab SFX", "Audio & Efek Suara Lab")}</div>
          <div class="set-audio-row">
            <button type="button" class="btn-outline ${sfx.enabled ? "active-solid" : ""}" id="set-sfx-toggle">
              ${sfx.enabled ? t("🔊 SFX ON", "🔊 SFX AKTIF") : t("🔇 SFX MUTED", "🔇 SFX MATI")}
            </button>
            <label class="set-vol-wrap">
              <span>Volume: <strong id="set-vol-val">${volPct}%</strong></span>
              <input type="range" id="set-vol-slider" min="0" max="100" value="${volPct}" />
            </label>
          </div>
        </div>

        <div class="set-section">
          <div class="set-label">💾 ${t("Progress Backup & Lab Reset", "Cadangan Progres & Reset Lab")}</div>
          <div class="set-data-grid">
            <button type="button" class="btn-outline" id="set-export">⬇ ${t("EXPORT JSON", "EKSPOR JSON")}</button>
            <button type="button" class="btn-outline" id="set-import">⬆ ${t("IMPORT JSON", "IMPOR JSON")}</button>
            <button type="button" class="btn-outline" id="set-reset-lab">↻ ${t("RESET LAB SESSION", "RESET SESI LAB")}</button>
            <button type="button" class="btn-outline danger" id="set-reset-all">${
              rt.settingsWipeConfirm
                ? t("⚠ CONFIRM WIPE ALL", "⚠ KONFIRMASI HAPUS SEMUA")
                : t("🗑 RESET ALL PROGRESS", "🗑 RESET SEMUA PROGRES")
            }</button>
          </div>
          ${rt.settingsNotice ? `<div class="flag-fb ok" style="margin-top:8px;">${escapeHtml(rt.settingsNotice)}</div>` : ""}
        </div>

        <div class="set-footer">
          <span>MIT Open-Source · 100% Local Rust WASM</span>
          <a href="https://github.com/wwerrss/cyberpress" target="_blank" rel="noopener noreferrer" class="link-btn">
            GitHub: wwerrss/cyberpress ↗
          </a>
        </div>
      </div>
    </div>
  `;

  slot.querySelector("#set-close")?.addEventListener("click", () => {
    rt.settingsOpen = false;
    renderSettingsModal(root, rt);
  });
  slot.querySelector("#settings-overlay")?.addEventListener("click", (ev) => {
    if (ev.target === ev.currentTarget) {
      rt.settingsOpen = false;
      renderSettingsModal(root, rt);
    }
  });

  slot.querySelectorAll<HTMLButtonElement>("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = (btn.dataset.setLang as Lang) ?? "en";
      sfx.playClick();
      applyLanguageLive(root, rt, next);
    });
  });

  slot.querySelectorAll<HTMLButtonElement>("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dark = btn.dataset.setTheme === "dark";
      document.documentElement.classList.toggle("theme-dark", dark);
      safeStorageSet(STORAGE_THEME, dark ? "dark" : "paper");
      sfx.playClick();
      renderSettingsModal(root, rt);
    });
  });

  slot.querySelector("#set-sfx-toggle")?.addEventListener("click", () => {
    sfx.enabled = !sfx.enabled;
    if (sfx.enabled) sfx.playClick();
    renderSettingsModal(root, rt);
  });

  slot.querySelector("#set-vol-slider")?.addEventListener("input", (ev) => {
    const val = Number((ev.target as HTMLInputElement).value);
    sfx.volume = Math.max(0, Math.min(1, val / 100));
    const lbl = slot.querySelector("#set-vol-val");
    if (lbl) lbl.textContent = `${val}%`;
  });

  slot.querySelector("#set-export")?.addEventListener("click", () => {
    const json = rt.bridge.exportProgress();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cyberpress-progress.json";
    a.click();
    URL.revokeObjectURL(url);
    rt.settingsNotice = t("Progress JSON exported cleanly!", "File JSON progres berhasil diunduh!");
    renderSettingsModal(root, rt);
  });

  slot.querySelector("#set-import")?.addEventListener("click", () => {
    const fileInput = root.querySelector("#file-import") as HTMLInputElement | null;
    fileInput?.click();
  });

  slot.querySelector("#set-reset-lab")?.addEventListener("click", () => {
    rt.bridge.resetLab();
    rt.state = rt.bridge.getState();
    rt.topology?.update(rt.state.network);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    const logEl = root.querySelector("#packet-log");
    if (logEl) {
      logEl.innerHTML = `<div class="packet-log-empty">${t(
        "Lab reset cleanly! Your XP, Streak & Flags stay safely saved.",
        "Lab di-reset bersih! XP, Streak & Flag kamu tetap tersimpan aman."
      )}</div>`;
    }
    rt.settingsNotice = t("Active lab session reset (XP & Flags preserved).", "Sesi lab aktif di-reset (XP & Flag aman).");
    sfx.playClick();
    refreshActiveViews(root, rt);
    renderSettingsModal(root, rt);
  });

  slot.querySelector("#set-reset-all")?.addEventListener("click", () => {
    if (!rt.settingsWipeConfirm) {
      rt.settingsWipeConfirm = true;
      renderSettingsModal(root, rt);
      return;
    }
    rt.settingsWipeConfirm = false;
    rt.bridge.resetProgressAll();
    rt.bridge.resetLab();
    rt.state = rt.bridge.getState();
    saveProgress(rt);
    rt.topology?.update(rt.state.network);
    rt.hardwareLabRoom?.update(rt.state.hardware_scenarios);
    rt.hardwareLabSolo?.update(rt.state.hardware_scenarios);
    rt.settingsNotice = t("All progress, XP, and flags have been reset to 0.", "Seluruh progres, XP & flag telah di-reset ke 0.");
    refreshActiveViews(root, rt);
    renderSettingsModal(root, rt);
  });
}

function getTabMeta(tab: RightLabTab): DockTabItem {
  switch (tab) {
    case "terminal":
      return { id: "terminal", icon: "💻", label: t("2D Topology + Terminal", "Topologi 2D + Terminal"), closable: false };
    case "hardware":
      return { id: "hardware", icon: "⚙", label: t("Cold Boot 3D Lab", "Lab 3D Cold Boot"), closable: true };
    case "osint":
      return { id: "osint", icon: "🔎", label: "CyberScan / CVE", closable: true };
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
  if (!rt.dockTabs.some((d) => d.id === tab)) {
    rt.dockTabs.push(getTabMeta(tab));
  }
  rt.activeRightTab = tab;

  const sv = root.querySelector("#split-view") as HTMLElement;
  sv.classList.remove("split-collapsed");
  if (!rt.labFullscreen) {
    sv.style.gridTemplateColumns = `${rt.splitPct}% 6px ${100 - rt.splitPct}%`;
  }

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
    <button type="button" class="dock-exit-btn" id="btn-dock-collapse" title="${t("Hide Split View (reopen anytime in header)", "Sembunyikan Split View (bisa dibuka lagi di header)")}">—</button>
    <div class="dock-tab-list">
      ${rt.dockTabs
        .map(
          (d) => `
          <div class="dock-tab-pill ${d.id === rt.activeRightTab ? "active" : ""}" data-dock-tab="${d.id}">
            <span>${d.icon} ${escapeHtml(d.label)}</span>
            ${d.closable ? `<button type="button" class="dock-tab-close" data-dock-close="${d.id}" title="${t("Close tab", "Tutup tab")}">×</button>` : ""}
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
      rt.dockTabs = rt.dockTabs.filter((d) => d.id !== id);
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
  if (!rt.splitVisible) {
    rt.labFullscreen = false;
    sv.classList.remove("lab-fullscreen");
    sv.style.gridTemplateColumns = "";
  } else if (!rt.labFullscreen) {
    sv.style.gridTemplateColumns = `${rt.splitPct}% 6px ${100 - rt.splitPct}%`;
  }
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
    if (!dragging || window.innerWidth <= 860 || !rt.splitVisible || rt.labFullscreen) return;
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
  rt.streakPopoverOpen = false;
  renderStreakPopover(root, rt);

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
            text: `${t("Agentic AI Guardrail verified!", "Agentic AI Guardrail teruji!")} ${unlockedFlag} (+160 XP)`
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
            text: `${t("View Site Complete!", "View Site Selesai!")} ${unlockedFlag}`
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
      <span class="gp-tag">${t("CYBERPRESS GLOSSARY", "GLOSARIUM CYBERPRESS")}</span>
      <button type="button" class="gp-close" id="gp-close">✕</button>
    </div>
    <h4>${escapeHtml(entry.title)}</h4>
    <p>${escapeHtml(entry.summary)}</p>
    <div class="gp-analogy"><strong>${t("Analogy:", "Analogi:")}</strong> ${escapeHtml(entry.analogy)}</div>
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
    badge.title = `${t("Rank", "Peringkat")}: ${rank} (${t("Click to open Profile & Radar", "Klik untuk buka Profil & Radar")})`;
  }
  if (streakEl) {
    const streak = computeStreakDays(rt.state.progress.activity_dates);
    streakEl.textContent = `🔥 ${streak} ${t("Days", "Hari")}`;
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
