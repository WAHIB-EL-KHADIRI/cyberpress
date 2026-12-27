import { sfx } from "./sfx";
import type { EchoReply } from "./types";
import type { ViewSiteKind } from "./view-sites";
import type { LabBridge } from "./wasm-bridge";

export interface EchoTurn {
  prompt: string;
  reply: EchoReply;
}

export interface EchoUiState {
  mode: "minimized" | "floating" | "docked";
  persona: "santai" | "soc" | "rust";
  snoozed: boolean;
  showDisclaimer: boolean;
  history: EchoTurn[];
  draft: string;
}

export interface EchoHandlers {
  onOpenViewSite: (site: ViewSiteKind) => void;
  onRunCommand: (cmd: string) => void;
  onUiChange: () => void;
}

export function createInitialEchoState(): EchoUiState {
  return {
    mode: "minimized",
    persona: "santai",
    snoozed: false,
    showDisclaimer: true,
    history: [],
    draft: ""
  };
}

export function renderEchoTutor(
  dockSlot: HTMLElement,
  floatSlot: HTMLElement,
  ui: EchoUiState,
  moduleId: string,
  lastCmd: string,
  lastOut: string,
  bridge: LabBridge,
  handlers: EchoHandlers
): void {
  if (ui.mode === "minimized") {
    dockSlot.innerHTML = "";
    dockSlot.classList.add("hidden");
    floatSlot.innerHTML = `
      <button type="button" class="echo-fab" id="echo-open-fab" title="Buka Echo AI Mentor (Offline Rust WASM)">
        <span class="echo-mascot">👾</span>
        <span>Echo Mentor</span>
      </button>`;
    floatSlot.querySelector("#echo-open-fab")?.addEventListener("click", () => {
      sfx.playClick();
      ui.mode = "docked";
      handlers.onUiChange();
    });
    return;
  }

  const panelHtml = buildEchoPanelHtml(ui);

  if (ui.mode === "docked") {
    floatSlot.innerHTML = "";
    dockSlot.classList.remove("hidden");
    dockSlot.innerHTML = panelHtml;
    bindEchoPanelEvents(dockSlot, ui, moduleId, lastCmd, lastOut, bridge, handlers);
  } else {
    dockSlot.innerHTML = "";
    dockSlot.classList.add("hidden");
    floatSlot.innerHTML = `<div class="echo-float-wrap">${panelHtml}</div>`;
    bindEchoPanelEvents(floatSlot, ui, moduleId, lastCmd, lastOut, bridge, handlers);
  }
}

function buildEchoPanelHtml(ui: EchoUiState): string {
  const turnsHtml =
    ui.history.length === 0
      ? `
        <div class="echo-welcome">
          <div class="echo-bot-badge">👾 Echo · Offline Rust WASM</div>
          <p>Halo bro! Ada yang bisa aku bantu di modul ini?</p>
          <div class="echo-quick-pills">
            <button type="button" class="echo-pill" data-echo-q="Saya mentok!">Saya mentok!</button>
            <button type="button" class="echo-pill" data-echo-q="Apakah langkah saya sudah benar?">Apakah langkahku benar?</button>
            <button type="button" class="echo-pill" data-echo-q="Jelaskan konsep modul ini">Jelaskan konsep</button>
            <button type="button" class="echo-pill" data-echo-q="Review performa modul ini">Review performa</button>
          </div>
        </div>`
      : ui.history
          .map(
            (t) => `
            <div class="echo-turn">
              <div class="echo-msg user">${escapeHtml(t.prompt)}</div>
              <div class="echo-msg bot">
                <div class="echo-bot-badge">👾 ${escapeHtml(t.reply.persona_name)}</div>
                <p>${escapeHtml(t.reply.message)}</p>
                <div class="echo-tip">💡 ${escapeHtml(t.reply.checklist_tip)}</div>
                <div class="echo-actions">
                  ${
                    t.reply.suggested_site
                      ? `<button type="button" class="echo-act-btn" data-echo-site="${escapeAttr(t.reply.suggested_site)}">🌐 Buka View Site</button>`
                      : ""
                  }
                  ${
                    t.reply.suggested_cmd
                      ? `<button type="button" class="echo-act-btn" data-echo-cmd="${escapeAttr(t.reply.suggested_cmd)}">▶ ${escapeHtml(t.reply.suggested_cmd)}</button>`
                      : ""
                  }
                </div>
              </div>
            </div>`
          )
          .join("");

  return `
    <div class="echo-panel">
      <div class="echo-header">
        <div class="echo-title-row">
          <span class="echo-mascot">👾</span>
          <div>
            <strong>Echo <span class="echo-beta">v4.0</span></strong>
            <small>Mentor Kontekstual Offline</small>
          </div>
        </div>
        <div class="echo-ctrl-btns">
          <button type="button" class="echo-icon-btn" id="echo-restart" title="Mulai ulang chat">↻</button>
          <button type="button" class="echo-icon-btn" id="echo-dock-toggle" title="${ui.mode === "docked" ? "Mode Melayang" : "Dock Kolom Kiri"}">${ui.mode === "docked" ? "◫" : "◧"}</button>
          <button type="button" class="echo-icon-btn" id="echo-minimize" title="Tutup">✕</button>
        </div>
      </div>

      <div class="echo-persona-bar">
        <button type="button" class="echo-ptab ${ui.persona === "santai" ? "active" : ""}" data-epersona="santai">Mentor Santai</button>
        <button type="button" class="echo-ptab ${ui.persona === "soc" ? "active" : ""}" data-epersona="soc">Senior SOC</button>
        <button type="button" class="echo-ptab ${ui.persona === "rust" ? "active" : ""}" data-epersona="rust">Rust Architect</button>
      </div>

      <div class="echo-body" id="echo-body">
        ${turnsHtml}
        ${
          ui.history.length > 0
            ? `<div class="echo-quick-pills compact">
                 <button type="button" class="echo-pill" data-echo-q="Saya mentok!">Saya mentok!</button>
                 <button type="button" class="echo-pill" data-echo-q="Apakah langkah saya sudah benar?">Cek langkahku</button>
               </div>`
            : ""
        }
      </div>

      ${
        ui.showDisclaimer
          ? `<div class="echo-disclaimer">
               <span>Echo tidak membocorkan jawaban/flag — membimbing langkah demi langkah.</span>
               <button type="button" id="echo-close-disc">×</button>
             </div>`
          : ""
      }

      <form class="echo-form" id="echo-form">
        <input type="text" id="echo-input" value="${escapeAttr(ui.draft)}" placeholder="Tanya Echo tentang modul ini..." autocomplete="off" />
        <button type="submit" class="echo-send">▶</button>
      </form>
    </div>
  `;
}

function bindEchoPanelEvents(
  root: HTMLElement,
  ui: EchoUiState,
  moduleId: string,
  lastCmd: string,
  lastOut: string,
  bridge: LabBridge,
  handlers: EchoHandlers
): void {
  const send = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    sfx.playClick();
    const reply = bridge.runEchoTutor(moduleId, ui.persona, clean, lastCmd, lastOut);
    ui.history.push({ prompt: clean, reply });
    ui.draft = "";
    handlers.onUiChange();
  };

  root.querySelector("#echo-restart")?.addEventListener("click", () => {
    sfx.playClick();
    ui.history = [];
    handlers.onUiChange();
  });

  root.querySelector("#echo-dock-toggle")?.addEventListener("click", () => {
    sfx.playClick();
    ui.mode = ui.mode === "docked" ? "floating" : "docked";
    handlers.onUiChange();
  });

  root.querySelector("#echo-minimize")?.addEventListener("click", () => {
    ui.mode = "minimized";
    handlers.onUiChange();
  });

  root.querySelector("#echo-close-disc")?.addEventListener("click", () => {
    ui.showDisclaimer = false;
    handlers.onUiChange();
  });

  root.querySelectorAll<HTMLButtonElement>("[data-epersona]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.playClick();
      ui.persona = (btn.dataset.epersona as EchoUiState["persona"]) ?? "santai";
      handlers.onUiChange();
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-echo-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      send(btn.dataset.echoQ ?? "");
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-echo-site]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const site = btn.dataset.echoSite as ViewSiteKind;
      if (site) handlers.onOpenViewSite(site);
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-echo-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.echoCmd;
      if (cmd) handlers.onRunCommand(cmd);
    });
  });

  root.querySelector("#echo-input")?.addEventListener("input", (ev) => {
    ui.draft = (ev.target as HTMLInputElement).value;
  });

  root.querySelector("#echo-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const inp = root.querySelector("#echo-input") as HTMLInputElement;
    send(inp.value);
  });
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
