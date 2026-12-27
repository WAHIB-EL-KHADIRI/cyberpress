import * as THREE from "three";

import { getLang, t } from "./i18n";
import { sfx } from "./sfx";
import type { HardwarePart, HardwareScenario, HardwareSlot, SlotValidationResult } from "./types";

interface SlotVisual {
  slot: HardwareSlot;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  fillMat: THREE.MeshStandardMaterial;
}

interface DeskPartVisual {
  part: HardwarePart;
  group: THREE.Group;
  baseY: number;
}

export class Hardware3DLab {
  private container: HTMLElement;
  private scenarios: HardwareScenario[] = [];
  private activeScenarioId = "pc-desktop";
  private selectedPartId: string | null = null;
  private inspectedPart: HardwarePart | null = null;
  private intercomText = "";
  private lastFeedbackOk = true;
  private showCaseFile = false;
  private caseFileTab: "briefing" | "parts" = "briefing";
  private showAudioPopover = false;
  private isFullscreen = false;
  private onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult;
  private onPowerOn: (scenarioId: string) => SlotValidationResult;
  private onResetScenario?: (scenarioId: string) => void;
  private canvasAbort: AbortController | null = null;

  // Three.js runtime state
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private slotVisuals: SlotVisual[] = [];
  private deskPartVisuals: DeskPartVisual[] = [];
  private powerButtonMesh: THREE.Mesh | null = null;
  private powerButtonMat: THREE.MeshStandardMaterial | null = null;
  private caseFileObj: THREE.Object3D | null = null;
  private helpTabletObj: THREE.Object3D | null = null;
  private animatedFans: THREE.Object3D[] = [];
  private rackLeds: THREE.MeshStandardMaterial[] = [];
  private monitorTexture: THREE.CanvasTexture | null = null;
  private proceduralTextures: THREE.CanvasTexture[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private rafId: number | null = null;
  private autoRotate = false;
  private isDragging = false;
  private dragMoved = false;
  private lastX = 0;
  private lastY = 0;

  // Smooth orbital + cinematic zoom-on-inspect camera state
  private azimuth = 0.06;
  private polar = 0.98;
  private radius = 5.15;
  private targetRadius = 5.15;
  private lookAtCur = new THREE.Vector3(-0.18, 0.35, 0.08);
  private lookAtGoal = new THREE.Vector3(-0.18, 0.35, 0.08);

  private hoveredInfo: { kind: "slot" | "part" | "power" | "casefile" | "helptablet"; id: string } | null = null;
  private hudEl: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult,
    onPowerOn: (scenarioId: string) => SlotValidationResult,
    onResetScenario?: (scenarioId: string) => void
  ) {
    this.container = container;
    this.onInstall = onInstall;
    this.onPowerOn = onPowerOn;
    this.onResetScenario = onResetScenario;
  }

  refreshLanguage(scenarios: HardwareScenario[]): void {
    this.scenarios = scenarios;
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (sc) this.intercomText = sc.intercom_start;
    this.renderShell();
  }

  setActiveScenario(scenarioId: string): void {
    if (this.scenarios.some((s) => s.id === scenarioId)) {
      this.activeScenarioId = scenarioId;
      this.selectedPartId = null;
      this.inspectedPart = null;
      this.resetCameraGoal();
      const sc = this.scenarios.find((s) => s.id === scenarioId);
      if (sc) this.intercomText = sc.intercom_start;
      this.renderShell();
    }
  }

  update(scenarios: HardwareScenario[]): void {
    this.scenarios = scenarios;
    if (!this.scenarios.some((s) => s.id === this.activeScenarioId) && this.scenarios.length > 0) {
      this.activeScenarioId = this.scenarios[0].id;
    }
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (sc && !this.intercomText) {
      this.intercomText = sc.intercom_start;
    }
    this.renderShell();
  }

  resize(): void {
    if (!this.renderer || !this.camera) return;
    const wrap = this.container.querySelector(".hw3d-canvas-wrap") as HTMLElement | null;
    if (!wrap) return;
    const w = Math.max(260, wrap.clientWidth);
    const h = Math.max(260, wrap.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private resetCameraGoal(): void {
    this.azimuth = 0.06;
    this.polar = 0.98;
    this.targetRadius = 5.15;
    this.lookAtGoal.set(-0.18, 0.35, 0.08);
  }

  private focusOnPosition(x: number, y: number, z: number): void {
    this.lookAtGoal.set(x, y + 0.05, z);
    this.targetRadius = 3.25;
  }

  private renderShell(): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;

    const installedCount = sc.slots.filter((s) => s.installed_part !== null).length;
    const readyForPower = installedCount === sc.slots.length;
    const booted = sc.powered_on;

    const scenarioTabs = this.scenarios
      .map(
        (s) => `
          <button type="button" class="hw-tab ${s.id === sc.id ? "active" : ""}" data-sc="${s.id}">
            ${escapeHtml(shortScenarioLabel(s.id))}
          </button>`
      )
      .join("");

    const partsHtml = sc.parts
      .map((p) => {
        const installed = sc.slots.some((s) => s.installed_part === p.id);
        const selected = this.selectedPartId === p.id;
        return `
          <button
            type="button"
            class="hw-part ${selected ? "selected" : ""} ${installed ? "installed" : ""}"
            data-part="${p.id}"
          >
            <div class="hw-part-top">
              <span class="hw-part-swatch" style="background:${p.color_hex}"></span>
              <span class="hw-part-cat">${escapeHtml(
                installed
                  ? t("✓ INSTALLED (INSPECT)", "✓ TERPASANG (INSPEKSI)")
                  : p.is_decoy
                    ? t("INSPECT CAREFULLY", "PERIKSA FUNGSI")
                    : p.category
              )}</span>
            </div>
            <strong>${escapeHtml(p.label)}</strong>
            <small>${escapeHtml(p.analogy)}</small>
          </button>`;
      })
      .join("");

    const slotChipsHtml = sc.slots
      .map((slot) => {
        const filled = slot.installed_part !== null;
        return `
          <button type="button" class="hw-slot-chip ${filled ? "filled" : ""}" data-slot="${slot.id}">
            <span class="slot-dot" style="background:${filled ? "#22c55e" : slot.accent_hex}"></span>
            <span>${escapeHtml(slot.label)}</span>
            <small>${filled ? t("✓ SEATED", "✓ TERPASANG") : t("CLICK INSTALL", "KLIK PASANG")}</small>
          </button>`;
      })
      .join("");

    const audioPopoverHtml = this.showAudioPopover
      ? `
        <div class="cb-audio-pop" id="cb-audio-pop">
          <div class="cb-audio-row">
            <span>${t("Sound Effects (SFX)", "Efek Suara (SFX)")}</span>
            <button type="button" class="cb-hud-btn ${sfx.enabled ? "primary" : ""}" id="cb-sfx-toggle">${sfx.enabled ? "ON" : "OFF"}</button>
          </div>
          <label class="cb-audio-vol">
            <span>Master Volume: <strong>${Math.round(sfx.volume * 100)}%</strong></span>
            <input type="range" id="cb-vol-slider" min="0" max="100" value="${Math.round(sfx.volume * 100)}" />
          </label>
        </div>`
      : "";

    const caseFileModalHtml = this.showCaseFile
      ? `
        <div class="cf-overlay" id="cf-overlay">
          <div class="cf-dossier" role="dialog" aria-label="Case File ${escapeAttr(sc.case_id)}">
            <div class="cf-tabs">
              <button type="button" class="cf-tab ${this.caseFileTab === "briefing" ? "active" : ""}" data-cftab="briefing">
                Case File (${escapeHtml(sc.case_id)})
              </button>
              <button type="button" class="cf-tab ${this.caseFileTab === "parts" ? "active" : ""}" data-cftab="parts">
                Parts &amp; Function (${sc.parts.length} ${t("Objects", "Objek")})
              </button>
              <button type="button" class="cf-close" id="cf-close">${t("CLOSE ✕", "TUTUP ✕")}</button>
            </div>
            <div class="cf-body">
              ${
                this.caseFileTab === "briefing"
                  ? `<div class="cf-stamp">CASE FILE — ${escapeHtml(sc.case_id)} · CONFIDENTIAL FORENSIC LAB</div>
                     <h4>${escapeHtml(sc.title)}</h4>
                     <p class="cf-narrative">${escapeHtml(sc.briefing)}</p>
                     <div class="cf-steps">
                       <strong>${t("Cold Boot v4.2 Procedure:", "Prosedur Cold Boot v4.2:")}</strong>
                       <ol>
                         <li>${t(
                           "Click any 3D component on the left bench to <strong>zoom-inspect</strong> &amp; select it (or click the 3D <strong>Manila Case File</strong> on the corner!).",
                           "Klik komponen 3D di atas meja (kiri) untuk <strong>zoom inspeksi</strong> &amp; memilihnya (atau klik map <strong>Case File 3D</strong> ber-tab warna di pojok meja!)."
                         )}</li>
                         <li>${t(
                           "Distinguish authentic desktop parts from <strong>decoys</strong> by physical shape &amp; the <em>Parts &amp; Function</em> tab!",
                           "Bedakan komponen asli vs <strong>jebakan (decoy)</strong> dari bentuk fisiknya &amp; tab <em>Parts &amp; Function</em>!"
                         )}</li>
                         <li>${t(
                           "Click a glowing target slot inside the 3D chassis/rack to seat your selected component.",
                           "Klik kotak slot bercahaya di dalam casing/rak 3D untuk memasang model 3D komponen tersebut."
                         )}</li>
                         <li>${t(
                           `Once all <strong>${sc.slots.length}/${sc.slots.length} core parts</strong> are seated, flip the red <strong>POWER Switch</strong> on the front of the chassis or HUD!`,
                           `Setelah semua <strong>${sc.slots.length}/${sc.slots.length} komponen inti</strong> terpasang, klik <strong>Saklar POWER Merah</strong> di depan casing atau HUD agar monitor 3D booting!`
                         )}</li>
                       </ol>
                     </div>`
                  : `<div class="cf-stamp">PARTS &amp; FUNCTION — ${t("EVIDENCE CHECKLIST", "CHECKLIST PEMERIKSAAN BUKTI")} (${sc.parts.length} ${t("OBJECTS", "OBJEK")})</div>
                     <div class="cf-parts-list">
                       ${sc.parts
                         .map((p) => {
                           const placed = sc.slots.some((s) => s.installed_part === p.id);
                           return `
                           <div class="cf-part-row">
                             <div class="cf-part-name">
                               <span class="cf-chk">${placed ? "☑" : "☐"}</span>
                               <span class="hw-part-swatch" style="background:${p.color_hex}"></span>
                               <strong>${escapeHtml(p.label)}</strong>
                               <span class="cf-cat">${escapeHtml(p.category)}</span>
                             </div>
                             <div><strong style="color:#b91c1c;">Function:</strong> ${escapeHtml(p.function_desc)}</div>
                             <div><strong style="color:#b91c1c;">Position:</strong> ${escapeHtml(p.position_desc)}</div>
                           </div>`;
                         })
                         .join("")}
                     </div>`
              }
            </div>
          </div>
        </div>`
      : "";

    const inspectBanner = this.inspectedPart
      ? `<div class="cb-inspect-card">
           <div>
             <strong>🔍 ${t("ZOOM INSPECT:", "INSPEKSI ZOOM:")} ${escapeHtml(this.inspectedPart.label)}</strong>
             <span>${escapeHtml(this.inspectedPart.function_desc)} · <em>${escapeHtml(this.inspectedPart.position_desc)}</em></span>
           </div>
           <button type="button" class="cb-hud-btn" id="cb-unzoom">🎯 ${t("RESET CAMERA", "RESET KAMERA")}</button>
         </div>`
      : "";

    const centerCounterHtml = booted
      ? `<span class="cb-counter done">✓ ${t("POWER ON · BOOT COMPLETE", "POWER ON · BOOTING BERHASIL")}</span>`
      : readyForPower
        ? `<button type="button" class="cb-power-cta" id="cb-power-btn">⚡ ${t("POWER ON SYSTEM", "NYALAKAN POWER")} (${installedCount}/${sc.slots.length})</button>`
        : `<button type="button" class="cb-counter clickable-counter" id="cb-power-btn" title="${t("Click to test POST / see remaining parts", "Klik untuk cek komponen yang belum terpasang")}">${installedCount} / ${sc.slots.length} ${t("Parts placed", "Terpasang")}</button>`;

    this.disposeThree();

    this.container.innerHTML = `
      <div class="cb-wrapper ${this.isFullscreen ? "is-fullscreen" : ""}">
        <div class="hw-header">
          <div class="hw-tabs">${scenarioTabs}</div>
        </div>

        <div class="cb-stage">
          <div class="cb-hud-top">
            <div class="cb-hud-left">
              <button type="button" class="cb-hud-btn primary" id="cb-casefile">📁 Case File (${escapeHtml(sc.case_id)})</button>
              <button type="button" class="cb-hud-btn" id="cb-help">💡 ${t("Ask for Help", "Minta Bantuan")}</button>
            </div>
            <div class="cb-hud-center">${centerCounterHtml}</div>
            <div class="cb-hud-right">
              <button type="button" class="cb-hud-btn" id="cb-reset-3d" title="${t("Reset this 3D scenario to rebuild from scratch", "Ulangi rakit skenario 3D ini dari awal")}">↺ ${t("Reset 3D", "Reset 3D")}</button>
              <button type="button" class="cb-hud-btn" id="cb-audio-btn" title="${t("Audio Settings", "Pengaturan Audio")}">${sfx.enabled ? "🔊" : "🔇"}</button>
              <button type="button" class="cb-hud-btn" id="cb-autorotate" title="${t("Auto-rotate camera", "Putar otomatis")}">${this.autoRotate ? "⏸" : "↻"}</button>
              <button type="button" class="cb-hud-btn" id="cb-resetcam" title="${t("Reset camera angle", "Reset kamera")}">🎯</button>
              <button type="button" class="cb-hud-btn" id="cb-fullscreen" title="${t("Toggle Fullscreen", "Mode Layar Penuh")}">${this.isFullscreen ? t("⤢ EXIT", "⤢ KELUAR") : "⛶ FULL"}</button>
            </div>
          </div>

          ${audioPopoverHtml}

          <div class="hw3d-canvas-wrap ${this.isFullscreen ? "tall" : ""}" id="hw3d-canvas-wrap"></div>

          <div class="cb-bottom-overlay">
            <div class="cb-micro-prompt" id="hw3d-hud">
              ${t(
                "CLICK any 3D part on the bench to zoom-inspect & select · CLICK a glowing slot to install · DRAG to orbit 360°",
                "KLIK komponen 3D di meja untuk zoom inspeksi & pilih · KLIK slot casing untuk pasang · DRAG putar 360°"
              )}
            </div>
            <div class="cb-intercom ${this.lastFeedbackOk ? "ok" : "err"}">
              <span class="cb-intercom-dot"></span>
              <span>${escapeHtml(this.intercomText || sc.intercom_start)}</span>
            </div>
          </div>
          ${caseFileModalHtml}
        </div>

        ${inspectBanner}

        <div class="hw-section-label">${t(
          `3D PARTS ON WORKBENCH (${sc.parts.length} OBJECTS — INCLUDES DECOYS!)`,
          `KOMPONEN 3D DI MEJA (${sc.parts.length} OBJEK — TERMASUK JEBAKAN / DECOY!)`
        )}</div>
        <div class="hw-parts-grid">${partsHtml}</div>

        <div class="hw-section-label">${t(
          `TARGET SLOTS (${sc.slots.length} SLOTS — CLICK IN 3D OR QUICK BUTTONS BELOW)`,
          `SLOT TARGET (${sc.slots.length} SLOT — KLIK DI MODEL 3D ATAU TOMBOL CEPAT DI BAWAH)`
        )}</div>
        <div class="hw-slot-chips">${slotChipsHtml}</div>
      </div>
    `;

    this.hudEl = this.container.querySelector("#hw3d-hud");

    this.container.querySelectorAll<HTMLButtonElement>(".hw-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.playClick();
        this.activeScenarioId = btn.dataset.sc ?? "pc-desktop";
        this.selectedPartId = null;
        this.inspectedPart = null;
        this.showCaseFile = false;
        this.showAudioPopover = false;
        const nextSc = this.scenarios.find((s) => s.id === this.activeScenarioId);
        this.intercomText = nextSc?.intercom_start ?? "";
        this.lastFeedbackOk = true;
        this.resetCameraGoal();
        this.renderShell();
      });
    });

    this.container.querySelector("#cb-casefile")?.addEventListener("click", () => {
      sfx.playClick();
      this.showCaseFile = true;
      this.renderShell();
    });

    this.container.querySelector("#cf-close")?.addEventListener("click", () => {
      this.showCaseFile = false;
      this.renderShell();
    });

    this.container.querySelector("#cf-overlay")?.addEventListener("click", (ev) => {
      if (ev.target === ev.currentTarget) {
        this.showCaseFile = false;
        this.renderShell();
      }
    });

    this.container.querySelectorAll<HTMLButtonElement>("[data-cftab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx.playClick();
        this.caseFileTab = (btn.dataset.cftab as "briefing" | "parts") ?? "briefing";
        this.renderShell();
      });
    });

    const triggerHelp = () => {
      sfx.playClick();
      const missing = sc.slots.find((s) => s.installed_part === null);
      if (missing) {
        this.intercomText = t(
          `Senior Mentor via Intercom: Look for the part fitting '${missing.label}'! Hint: ${missing.hint}`,
          `Senior Mentor via Interkom: Coba cari komponen untuk '${missing.label}'! Petunjuk: ${missing.hint}`
        );
      } else if (!sc.powered_on) {
        this.intercomText = t(
          "Senior Mentor via Intercom: All core components are seated! Flip the red POWER switch on the front of the 3D chassis or click ⚡ in the HUD!",
          "Senior Mentor via Interkom: Semua komponen inti sudah terpasang! Klik saklar POWER merah pada casing 3D atau tombol ⚡ di HUD!"
        );
      } else {
        this.intercomText = sc.intercom_complete;
      }
      this.lastFeedbackOk = true;
      this.updateIntercomUi();
    };
    this.container.querySelector("#cb-help")?.addEventListener("click", triggerHelp);

    this.container.querySelector("#cb-reset-3d")?.addEventListener("click", () => {
      sfx.playClick();
      this.selectedPartId = null;
      this.inspectedPart = null;
      this.resetCameraGoal();
      this.intercomText = t(
        "Senior Mentor via Intercom: 3D scenario reset! Rebuild cleanly from scratch.",
        "Senior Mentor via Interkom: Skenario 3D di-reset bersih! Silakan rakit ulang dari awal."
      );
      this.lastFeedbackOk = true;
      this.onResetScenario?.(this.activeScenarioId);
    });

    this.container.querySelector("#cb-power-btn")?.addEventListener("click", () => {
      this.triggerPowerOn();
    });

    this.container.querySelector("#cb-audio-btn")?.addEventListener("click", () => {
      this.showAudioPopover = !this.showAudioPopover;
      this.renderShell();
    });

    this.container.querySelector("#cb-sfx-toggle")?.addEventListener("click", () => {
      sfx.enabled = !sfx.enabled;
      if (sfx.enabled) sfx.playClick();
      this.renderShell();
    });

    this.container.querySelector("#cb-vol-slider")?.addEventListener("input", (ev) => {
      const val = Number((ev.target as HTMLInputElement).value);
      sfx.volume = Math.max(0, Math.min(1, val / 100));
      const lbl = this.container.querySelector(".cb-audio-vol strong");
      if (lbl) lbl.textContent = `${val}%`;
    });

    this.container.querySelector("#cb-autorotate")?.addEventListener("click", () => {
      this.autoRotate = !this.autoRotate;
      this.renderShell();
    });

    const resetCam = () => {
      this.resetCameraGoal();
      this.inspectedPart = null;
      this.updateCameraPosition();
    };
    this.container.querySelector("#cb-resetcam")?.addEventListener("click", resetCam);
    this.container.querySelector("#cb-unzoom")?.addEventListener("click", () => {
      this.resetCameraGoal();
      this.inspectedPart = null;
      this.renderShell();
    });

    this.container.querySelector("#cb-fullscreen")?.addEventListener("click", () => {
      this.isFullscreen = !this.isFullscreen;
      this.renderShell();
      window.setTimeout(() => this.resize(), 40);
    });

    this.container.querySelectorAll<HTMLButtonElement>(".hw-part").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.part ?? null;
        if (pid) this.selectPart(pid);
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>(".hw-slot-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.slot;
        if (sid) this.tryInstallSlot(sid);
      });
    });

    const wrap = this.container.querySelector("#hw3d-canvas-wrap") as HTMLElement | null;
    if (wrap) {
      this.mountThreeScene(wrap, sc, readyForPower, booted, triggerHelp);
    }
  }

  private selectPart(partId: string): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;
    const part = sc.parts.find((p) => p.id === partId) ?? null;
    const installedSlot = sc.slots.find((s) => s.installed_part === partId);
    if (installedSlot && part) {
      this.selectedPartId = null;
      this.inspectedPart = part;
      this.focusOnPosition(installedSlot.pos[0], installedSlot.pos[1], installedSlot.pos[2]);
      sfx.playClick();
      this.intercomText = t(
        `Already seated in '${installedSlot.label}': ${part.function_desc}`,
        `Sudah terpasang di '${installedSlot.label}': ${part.function_desc}`
      );
      this.lastFeedbackOk = true;
      this.renderShell();
      return;
    }
    this.selectedPartId = partId;
    this.inspectedPart = part;
    if (part) {
      this.focusOnPosition(part.desk_pos[0], part.desk_pos[1], part.desk_pos[2]);
    }
    sfx.playClick();
    this.intercomText = part
      ? t(
          `Inspecting '${part.label}': ${part.analogy} — Now click the matching glowing slot in the 3D chassis!`,
          `Inspeksi '${part.label}': ${part.analogy} — Sekarang klik slot yang cocok di casing 3D!`
        )
      : t("Component selected.", "Komponen dipilih.");
    this.lastFeedbackOk = true;
    this.renderShell();
  }

  private tryInstallSlot(slotId: string): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;
    const slot = sc.slots.find((s) => s.id === slotId);
    if (slot?.installed_part) {
      const part = sc.parts.find((p) => p.id === slot.installed_part) ?? null;
      this.inspectedPart = part;
      this.focusOnPosition(slot.pos[0], slot.pos[1], slot.pos[2]);
      sfx.playClick();
      this.intercomText = part
        ? t(
            `Slot '${slot.label}' has '${part.label}' installed! Click ↺ Reset 3D if you want to rebuild.`,
            `Slot '${slot.label}' sudah terisi '${part.label}'! Klik ↺ Reset 3D kalau ingin merakit ulang.`
          )
        : t(`Slot '${slot.label}' is already filled.`, `Slot '${slot.label}' sudah terpasang.`);
      this.lastFeedbackOk = true;
      this.renderShell();
      return;
    }

    if (!this.selectedPartId) {
      sfx.playClick();
      this.intercomText = slot
        ? t(
            `Inspecting Slot '${slot.label}': ${slot.hint} (Pick a component on the left bench first!)`,
            `Inspeksi Slot '${slot.label}': ${slot.hint} (Pilih komponen dulu di meja kiri!)`
          )
        : t("Pick a component on the left bench first!", "Pilih komponen dulu di atas meja kiri!");
      this.lastFeedbackOk = true;
      this.updateIntercomUi();
      return;
    }

    const res = this.onInstall(sc.id, slotId, this.selectedPartId);
    this.intercomText = res.intercom;
    this.lastFeedbackOk = res.ok;
    if (res.ok) {
      sfx.playSnap();
      this.selectedPartId = null;
      this.inspectedPart = null;
      this.resetCameraGoal();
    } else {
      sfx.playError();
    }
    this.updateIntercomUi();
  }

  private triggerPowerOn(): void {
    const res = this.onPowerOn(this.activeScenarioId);
    this.intercomText = res.intercom;
    this.lastFeedbackOk = res.ok;
    if (res.ok) {
      sfx.playPowerBoot();
      this.resetCameraGoal();
    } else {
      sfx.playError();
    }
    this.updateIntercomUi();
  }

  private updateIntercomUi(): void {
    const box = this.container.querySelector(".cb-intercom");
    if (box) {
      box.className = `cb-intercom ${this.lastFeedbackOk ? "ok" : "err"}`;
      const span = box.querySelector("span:last-child");
      if (span) span.textContent = this.intercomText;
    }
  }

  // ==================== PROCEDURAL PBR CANVAS TEXTURES (0 KB EXTERNAL!) ====================

  private createSpeckledBenchTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#e8f1f8";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % 512;
        const y = (i * 137) % 512;
        ctx.fillStyle = i % 3 === 0 ? "rgba(56,189,248,0.12)" : "rgba(100,116,139,0.1)";
        ctx.fillRect(x, y, 3, 3);
      }
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 496, 496);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createMotherboardTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#166534";
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 512; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }

      // Gold/copper PCB traces
      ctx.strokeStyle = "#eab308";
      ctx.lineWidth = 2.5;
      for (let t = 0; t < 14; t++) {
        const y = 46 + t * 28;
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(138 + (t % 3) * 26, y);
        ctx.lineTo(166 + (t % 3) * 26, y + 18);
        ctx.lineTo(488, y + 18);
        ctx.stroke();
      }

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 20px monospace";
      ctx.fillText("CYBERPRESS AM5-PRO v4.0", 38, 468);
      ctx.font = "13px monospace";
      ctx.fillStyle = "#bbf7d0";
      ctx.fillText("PCIe 5.0 · DDR5 QUAD · RUST-VERIFIED", 38, 490);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createCpuIhsTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 236, 236);
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 36px monospace";
      ctx.textAlign = "center";
      ctx.fillText("RYZEN 7", 128, 110);
      ctx.font = "bold 24px monospace";
      ctx.fillStyle = "#475569";
      ctx.fillText("COLD BOOT", 128, 152);
      ctx.font = "18px monospace";
      ctx.fillText("8C / 16T", 128, 190);
      // Gold alignment triangle corner
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.moveTo(18, 238);
      ctx.lineTo(54, 238);
      ctx.lineTo(18, 202);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createChassisStencilTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#333740";
      ctx.fillRect(0, 0, 512, 192);
      // Crisp white cloud + binary stencil decal ala Cold Boot!
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(218, 92, 26, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(248, 72, 32, Math.PI, Math.PI * 2);
      ctx.arc(282, 92, 24, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 22px monospace";
      ctx.fillText("10 10", 242, 134);
      ctx.fillText("1110", 248, 160);
      ctx.font = "bold 16px monospace";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("CYBERPRESS LAB", 340, 110);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createKeyboardTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Two-tone slate & golden-yellow mechanical keyboard ala Cold Boot!
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 0, 512, 192);
      const rows = 5;
      const cols = 15;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 4 && c >= 3 && c <= 7) continue;
          const x = 14 + c * 32;
          const y = 16 + r * 33;
          const isAlpha = c >= 1 && c <= 10 && r >= 1 && r <= 3;
          const isNumpad = c >= 12;
          ctx.fillStyle =
            r === 0 && c === 0
              ? "#dc2626"
              : isAlpha || isNumpad
                ? "#facc15"
                : "#475569";
          ctx.fillRect(x, y, 27, 27);
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, 27, 27);
        }
      }
      // Yellow spacebar
      ctx.fillStyle = "#facc15";
      ctx.fillRect(110, 148, 155, 27);
      ctx.strokeStyle = "#1e293b";
      ctx.strokeRect(110, 148, 155, 27);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createCaseFileTexture(caseId: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#d9a96c";
      ctx.fillRect(0, 0, 256, 320);
      ctx.fillStyle = "#c28e50";
      ctx.fillRect(0, 0, 132, 26);
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 26, 240, 286);

      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-0.14);
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 4;
      ctx.strokeRect(-96, -26, 192, 52);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("CLASSIFIED", 0, 8);
      ctx.restore();

      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 20px monospace";
      ctx.fillText(`CASE #${caseId.slice(0, 8)}`, 28, 68);
      ctx.font = "bold 16px monospace";
      ctx.fillText("COLD BOOT LAB", 28, 224);
      ctx.font = "13px monospace";
      ctx.fillStyle = "#451a03";
      ctx.fillText(getLang() === "en" ? "CLICK OPEN DOSSIER" : "KLIK BUKA DOSSIER", 28, 252);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createHelpTabletTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 240, 176);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText("SENIOR MENTOR", 128, 62);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(38, 92, 180, 56);
      ctx.fillStyle = "#052e16";
      ctx.font = "bold 24px monospace";
      ctx.fillText("GET HELP", 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  private createPsuVentTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#090d16";
      for (let y = 14; y < 248; y += 20) {
        for (let x = 14; x < 248; x += 20) {
          ctx.beginPath();
          ctx.arc(x + ((y / 20) % 2) * 8, y, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, 240, 240);
    }
    const tex = new THREE.CanvasTexture(canvas);
    this.proceduralTextures.push(tex);
    return tex;
  }

  // ==================== MULTI-MESH 3D HARDWARE SCULPTURE FACTORY ====================

  private buildFanRotor(radius: number, bladeColor: number, hubColor: number): THREE.Group {
    const rotor = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.025, 14),
      new THREE.MeshStandardMaterial({ color: hubColor, roughness: 0.4, metalness: 0.5 })
    );
    rotor.add(hub);
    const bladeMat = new THREE.MeshStandardMaterial({ color: bladeColor, roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.78, 0.014, radius * 0.24), bladeMat);
      const ang = (i / 6) * Math.PI * 2;
      blade.position.set(Math.cos(ang) * radius * 0.45, 0, Math.sin(ang) * radius * 0.45);
      blade.rotation.y = -ang;
      blade.rotation.x = 0.25;
      rotor.add(blade);
    }
    return rotor;
  }

  private buildSculptedPart(
    part: HardwarePart,
    isSelected: boolean,
    registerFans: boolean
  ): THREE.Group {
    const g = new THREE.Group();
    const selEmissive = isSelected ? new THREE.Color(0x004cff) : new THREE.Color(0x000000);
    const selInt = isSelected ? 0.4 : 0;

    const std = (hex: number, rough = 0.4, metal = 0.35) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: rough,
        metalness: metal,
        emissive: selEmissive,
        emissiveIntensity: selInt
      });

    switch (part.id) {
      case "cpu-ryzen": {
        // Flat emerald PCB + brushed silver metallic IHS stamped with RYZEN 7 / COLD BOOT
        const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.32), std(0x15803d, 0.5, 0.15));
        g.add(pcb);
        const ihsTex = this.createCpuIhsTexture();
        const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.24), [
          std(0xcbd5e1, 0.25, 0.75),
          std(0xcbd5e1, 0.25, 0.75),
          new THREE.MeshStandardMaterial({ map: ihsTex, roughness: 0.25, metalness: 0.6, emissive: selEmissive, emissiveIntensity: selInt }),
          std(0xcbd5e1, 0.25, 0.75),
          std(0xcbd5e1, 0.25, 0.75),
          std(0xcbd5e1, 0.25, 0.75)
        ]);
        ihs.position.y = 0.024;
        g.add(ihs);
        break;
      }

      case "gpu-rtx": {
        // Iconic matte orange/copper shroud + 2 recessed black circular multi-blade fans + silver PCIe bracket!
        const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.13, 0.31), std(0xea580c, 0.35, 0.35));
        g.add(shroud);
        const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.33), std(0x1e293b, 0.4, 0.5));
        topTrim.position.y = -0.055;
        g.add(topTrim);
        // Silver rear PCIe I/O bracket
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.33), std(0xd1d5db, 0.25, 0.8));
        bracket.position.set(-0.38, 0.02, 0);
        g.add(bracket);
        // Gold PCIe x16 edge connector strip
        const pcie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.025), std(0xeab308, 0.3, 0.8));
        pcie.position.set(0.02, -0.08, 0.13);
        g.add(pcie);
        // Twin recessed dark circular fan wells + 6-blade spinning rotors!
        for (const fx of [-0.17, 0.17]) {
          const well = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 20), std(0x090d16, 0.6, 0.2));
          well.position.set(fx, 0.068, 0);
          g.add(well);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 8, 22), std(0x1f2937, 0.4, 0.5));
          rim.rotation.x = Math.PI / 2;
          rim.position.set(fx, 0.072, 0);
          g.add(rim);
          const rotor = this.buildFanRotor(0.1, 0x334155, 0xf97316);
          rotor.position.set(fx, 0.076, 0);
          g.add(rotor);
          if (registerFans) this.animatedFans.push(rotor);
        }
        break;
      }

      case "ram-ddr5": {
        // Slim emerald PCB bar + 8 distinct matte-black DRAM IC chips + gold edge fingers!
        const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.13), std(0x15803d, 0.45, 0.2));
        g.add(pcb);
        const goldPins = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.025), std(0xfacc15, 0.25, 0.85));
        goldPins.position.set(0, 0.004, 0.068);
        g.add(goldPins);
        const chipMat = std(0x0f172a, 0.35, 0.25);
        for (let i = 0; i < 8; i++) {
          const chip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.068), chipMat);
          chip.position.set(-0.225 + i * 0.064, 0.02, -0.008);
          g.add(chip);
        }
        break;
      }

      case "psu-650w": {
        // Brushed light-slate beveled cube + recessed circular top fan revealing cream blades + black AC socket!
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.38), std(0x94a3b8, 0.4, 0.55));
        g.add(body);
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 20), std(0x0f172a, 0.6, 0.2));
        well.position.y = 0.132;
        g.add(well);
        const fan = this.buildFanRotor(0.12, 0xe7e5e4, 0x334155);
        fan.position.y = 0.14;
        g.add(fan);
        if (registerFans) this.animatedFans.push(fan);
        // Side AC power inlet socket & red voltage switch
        const acSocket = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.1), std(0x0f172a, 0.5, 0.2));
        acSocket.position.set(0.21, -0.02, 0.06);
        g.add(acSocket);
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.04), std(0xdc2626, 0.4, 0.3));
        sw.position.set(0.21, -0.02, -0.08);
        g.add(sw);
        break;
      }

      case "ssd-nvme": {
        // Slim blue-and-white M.2 stick + controller IC + gold connector fingers!
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.115), std(0x1d4ed8, 0.4, 0.25));
        g.add(stick);
        const label = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.092), std(0xf8fafc, 0.45, 0.1));
        label.position.set(0.02, 0.004, 0);
        g.add(label);
        const ctrl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.026, 0.06), std(0x0f172a, 0.35, 0.3));
        ctrl.position.set(-0.12, 0.005, 0);
        g.add(ctrl);
        const pins = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.022, 0.098), std(0xfacc15, 0.25, 0.85));
        pins.position.set(-0.2, 0.002, 0);
        g.add(pins);
        break;
      }

      case "hdd-2tb": {
        // Dark matte-grey 3.5" housing + recessed silver top label + crimson stripe!
        const shell = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.44), std(0x334155, 0.45, 0.5));
        g.add(shell);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.36), std(0xe2e8f0, 0.3, 0.65));
        plate.position.y = 0.052;
        g.add(plate);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.02, 0.06), std(0xdc2626, 0.4, 0.2));
        stripe.position.set(0, 0.054, 0.11);
        g.add(stripe);
        break;
      }

      case "nic-wifi": {
        // Green PCIe card + silver rear I/O shield with 4 blue USB cutouts + 2 angled Wi-Fi antennas!
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.22), std(0x15803d, 0.45, 0.2));
        g.add(card);
        const shield = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.26), std(0xd1d5db, 0.25, 0.8));
        shield.position.set(-0.13, 0.05, 0);
        g.add(shield);
        // 4 modeled blue USB 3.0 ports on rear shield!
        for (let u = 0; u < 4; u++) {
          const usb = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.026, 0.036), std(0x2563eb, 0.3, 0.4));
          usb.position.set(-0.135, 0.05, -0.075 + u * 0.05);
          g.add(usb);
        }
        // Two angled dark Wi-Fi dipole antennas
        for (const az of [-0.07, 0.07]) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.26, 10), std(0x1e293b, 0.4, 0.3));
          ant.position.set(-0.17, 0.15, az);
          ant.rotation.z = 0.35;
          ant.rotation.x = az * 2.2;
          g.add(ant);
        }
        break;
      }

      case "decoy-charger": {
        // Matte black laptop AC power brick + green LED + coiled black power cord loops!
        const brick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.17), std(0x111827, 0.45, 0.2));
        g.add(brick);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.025), std(0x22c55e, 0.3, 0.2));
        led.position.set(0.1, 0.058, 0);
        g.add(led);
        for (const offset of [0, 0.022, 0.044]) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 18), std(0x0f172a, 0.6, 0.1));
          coil.rotation.x = Math.PI / 2;
          coil.position.set(0.18, -0.025 + offset, -0.06);
          g.add(coil);
        }
        break;
      }

      case "decoy-dongle": {
        // Tiny red-and-silver USB thumb body + metallic USB-A plug + slim vertical black mini-antenna!
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.042, 0.065), std(0xdc2626, 0.35, 0.3));
        g.add(body);
        const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.048), std(0xe2e8f0, 0.2, 0.85));
        usbPlug.position.set(-0.09, 0, 0);
        g.add(usbPlug);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.22, 10), std(0x0f172a, 0.4, 0.2));
        ant.position.set(0.05, 0.11, 0);
        ant.rotation.z = -0.18;
        g.add(ant);
        break;
      }

      case "decoy-laptop-gpu": {
        // Thin flat green MXM laptop PCB + single tiny recessed circular fan + red & black loose wire pigtail!
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.22), std(0x166534, 0.5, 0.15));
        g.add(board);
        const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.028, 16), std(0x1f2937, 0.5, 0.3));
        fanRing.position.set(0.06, 0.018, 0);
        g.add(fanRing);
        const wireCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.18, 0.01, 0.05),
          new THREE.Vector3(0.26, 0.02, 0.09),
          new THREE.Vector3(0.24, 0.01, 0.14)
        ]);
        const wireRed = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 10, 0.008, 6, false), std(0xef4444, 0.5, 0.1));
        g.add(wireRed);
        break;
      }

      case "router-core": {
        // Enterprise Dual-WAN Router with 4 antennas + front status LED strip!
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.13, 0.36), std(0x1d4ed8, 0.35, 0.45));
        g.add(box);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.02), std(0x38bdf8, 0.2, 0.2));
        strip.position.set(0, 0.01, 0.182);
        g.add(strip);
        for (const ax of [-0.2, -0.07, 0.07, 0.2]) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.32, 10), std(0x0f172a, 0.4, 0.3));
          ant.position.set(ax, 0.18, -0.15);
          g.add(ant);
        }
        break;
      }

      case "switch-24p":
      case "rack-patch": {
        // Managed Switch / Patch Panel with double row of RJ45 ports + rack ears
        const [sx, sy, sz] = part.desk_size;
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(sx, sy * 0.72, sz), std(part.id === "switch-24p" ? 0x15803d : 0x0284c7, 0.4, 0.5));
        g.add(chassis);
        for (let p = 0; p < 8; p++) {
          const port = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.08, sy * 0.24, 0.02), std(0x0f172a, 0.5, 0.2));
          port.position.set(-sx * 0.36 + p * (sx * 0.102), 0, sz * 0.505);
          g.add(port);
        }
        break;
      }

      default: {
        // Rich beveled chassis + front faceplate + status LED bar for remaining network/rack/forensic units
        const [dx, dy, dz] = part.desk_size;
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(dx, dy, dz),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(part.color_hex),
            roughness: 0.38,
            metalness: 0.4,
            emissive: selEmissive,
            emissiveIntensity: selInt
          })
        );
        g.add(base);
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(dx * 0.88, dy * 0.55, 0.02), std(0x0f172a, 0.4, 0.3));
        bezel.position.set(0, 0, dz * 0.505);
        g.add(bezel);
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(dx * 0.22, dy * 0.15, 0.024),
          std(part.is_decoy ? 0xf59e0b : 0x22c55e, 0.2, 0.2)
        );
        led.position.set(-dx * 0.28, 0, dz * 0.515);
        g.add(led);
        break;
      }
    }

    // Tag EVERY mesh in the sculpture so raycasting hits any sub-part cleanly
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.partId = part.id;
      }
    });
    return g;
  }

  // ==================== SCENE MOUNTING ====================

  private mountThreeScene(
    wrap: HTMLElement,
    sc: HardwareScenario,
    readyForPower: boolean,
    booted: boolean,
    onHelpTrigger: () => void
  ): void {
    try {
      const width = Math.max(280, wrap.clientWidth || 620);
      const height = Math.max(260, wrap.clientHeight || 380);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.setClearColor(0x1b2a3a, 1);
      renderer.domElement.className = "hw3d-canvas";
      wrap.innerHTML = "";
      wrap.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x1b2a3a, 10.5, 24);

      const camera = new THREE.PerspectiveCamera(43, width / height, 0.1, 45);
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.updateCameraPosition();

      // Bright Digital Forensics Cleanroom lighting + subtle cyan rim!
      scene.add(new THREE.AmbientLight(0xf1f5f9, 0.92));
      const overhead = new THREE.DirectionalLight(0xffffff, 1.3);
      overhead.position.set(2.2, 7.8, 4.2);
      scene.add(overhead);

      const cyanRim = new THREE.DirectionalLight(0x38bdf8, 0.5);
      cyanRim.position.set(-5.5, 3.8, -3.2);
      scene.add(cyanRim);

      this.slotVisuals = [];
      this.deskPartVisuals = [];
      this.animatedFans = [];
      this.rackLeds = [];
      this.powerButtonMesh = null;
      this.powerButtonMat = null;
      this.caseFileObj = null;
      this.helpTabletObj = null;

      this.buildLabRoomEnvironment(scene, sc);
      this.buildMonitorScreen(scene, sc, readyForPower, booted);
      this.buildScenarioStation(scene, sc, readyForPower, booted);
      this.buildDeskParts(scene, sc);

      for (const slot of sc.slots) {
        const installedPart = sc.parts.find((p) => p.id === slot.installed_part) ?? null;
        const vis = this.buildSlotVisual(slot, installedPart, booted);
        scene.add(vis.group);
        this.slotVisuals.push(vis);
      }

      this.bindCanvasEvents(renderer.domElement, onHelpTrigger);

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(wrap);

      const animate = () => {
        this.rafId = requestAnimationFrame(animate);
        const t = performance.now() * 0.001;

        // Smooth lerp camera zoom & lookAt target!
        this.radius += (this.targetRadius - this.radius) * 0.12;
        this.lookAtCur.lerp(this.lookAtGoal, 0.12);

        if (this.autoRotate && !this.isDragging) {
          this.azimuth += 0.004;
        }
        this.updateCameraPosition();

        const fanSpeed = booted ? 0.22 : readyForPower ? 0.035 : 0.0;
        for (const fan of this.animatedFans) {
          if (fan.userData.spinAxis === "z") {
            fan.rotation.z += fanSpeed;
          } else {
            fan.rotation.y += fanSpeed;
          }
        }

        for (const dp of this.deskPartVisuals) {
          const isSel = dp.part.id === this.selectedPartId;
          dp.group.position.y = isSel ? dp.baseY + 0.15 + Math.sin(t * 5) * 0.03 : dp.baseY;
        }

        if (this.powerButtonMat) {
          if (booted) {
            this.powerButtonMat.color.setHex(0x22c55e);
            this.powerButtonMat.emissive.setHex(0x22c55e);
            this.powerButtonMat.emissiveIntensity = 1.25;
          } else if (readyForPower) {
            this.powerButtonMat.color.setHex(0xef4444);
            this.powerButtonMat.emissive.setHex(0xef4444);
            this.powerButtonMat.emissiveIntensity = 0.75 + 0.75 * Math.sin(t * 7);
          } else {
            this.powerButtonMat.color.setHex(0xb91c1c);
            this.powerButtonMat.emissive.setHex(0x450a0a);
            this.powerButtonMat.emissiveIntensity = 0.35;
          }
        }

        this.rackLeds.forEach((mat, idx) => {
          mat.emissiveIntensity = 0.45 + 0.55 * Math.abs(Math.sin(t * (1.8 + idx * 0.55)));
        });

        renderer.render(scene, camera);
      };
      animate();
    } catch {
      wrap.innerHTML = `
        <div class="hw3d-fallback">
          <strong>Mode Ringan 2D Aktif</strong>
          <p>WebGL tidak tersedia — seluruh komponen &amp; tombol POWER tetap bisa dijalankan penuh lewat tombol di bawah!</p>
        </div>`;
    }
  }

  private buildLabRoomEnvironment(scene: THREE.Scene, sc: HardwareScenario): void {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 16),
      new THREE.MeshStandardMaterial({ color: 0x26394c, roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.15;
    scene.add(floor);

    // Cleanroom perforated-look back wall
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 0.2), wallMat);
    backWall.position.set(0, 2.0, -4.6);
    scene.add(backWall);

    // Glass-fronted Server Rack in center back alcove
    const rackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 3.5, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 })
    );
    rackFrame.position.set(-0.2, 0.9, -4.15);
    scene.add(rackFrame);

    for (let i = 0; i < 8; i++) {
      const ledColor = i % 3 === 0 ? 0x22c55e : i % 3 === 1 ? 0x38bdf8 : 0xf59e0b;
      const ledMat = new THREE.MeshStandardMaterial({
        color: ledColor,
        emissive: ledColor,
        emissiveIntensity: 0.85
      });
      this.rackLeds.push(ledMat);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.045, 0.04), ledMat);
      led.position.set(-0.78 + (i % 2) * 0.95, 2.2 - i * 0.28, -3.72);
      scene.add(led);
    }

    // Cleanroom Double Doors + Vertical Frosted Windows + Glowing Cyan Handprint Scanner (right back wall!)
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 3.3, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    doorFrame.position.set(2.9, 0.55, -4.46);
    scene.add(doorFrame);

    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 3.16, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
    );
    doorPanel.position.set(2.9, 0.55, -4.42);
    scene.add(doorPanel);

    for (const wx of [2.38, 3.42]) {
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.55, 0.18),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.15 })
      );
      win.position.set(wx, 1.05, -4.4);
      scene.add(win);
    }

    // Biometric Handprint Scanner next to cleanroom door
    const bioPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    bioPad.position.set(4.55, 0.92, -4.45);
    scene.add(bioPad);
    const bioGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.4 })
    );
    bioGlow.position.set(4.55, 0.92, -4.44);
    scene.add(bioGlow);

    // Left lab drawer cabinets with dark marbled countertop & cyan indirect under-glow!
    const leftCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.8, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
    );
    leftCab.position.set(-4.85, -0.25, -1.6);
    scene.add(leftCab);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.12, 5.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.3 })
    );
    counterTop.position.set(-4.85, 0.7, -1.6);
    scene.add(counterTop);

    const cyanUnderGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 5.1),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.2 })
    );
    cyanUnderGlow.position.set(-4.26, 0.62, -1.6);
    scene.add(cyanUnderGlow);

    // Bright speckled anti-static workbench tabletop
    const benchTex = this.createSpeckledBenchTexture();
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.25, 0.16, 2.85),
      [
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.42, metalness: 0.06 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      ]
    );
    deskTop.position.set(-0.22, 0.0, 0.16);
    scene.add(deskTop);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(5.42, 0.12, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 })
    );
    trim.position.set(-0.22, -0.05, 0.16);
    scene.add(trim);

    // Two-tone yellow & slate mechanical keyboard (back-center-left under monitor) + optical mouse
    const kbTex = this.createKeyboardTexture();
    const kbBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.055, 0.4),
      [
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      ]
    );
    kbBody.position.set(-1.12, 0.11, -0.58);
    scene.add(kbBody);

    const mouseBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.055, 0.27),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.35 })
    );
    mouseBody.position.set(-0.34, 0.11, -0.54);
    scene.add(mouseBody);

    // Clickable 3D Manila CASE FILE Folder with Red / Yellow / Green Index Tabs (front-left!)
    const cfTex = this.createCaseFileTexture(sc.case_id);
    const cfGroup = new THREE.Group();
    cfGroup.position.set(-2.06, 0.1, 1.06);
    cfGroup.rotation.y = 0.2;

    const cfMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.036, 0.7),
      [
        new THREE.MeshStandardMaterial({ color: 0xc28e50 }),
        new THREE.MeshStandardMaterial({ color: 0xc28e50 }),
        new THREE.MeshStandardMaterial({ map: cfTex, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0xc28e50 }),
        new THREE.MeshStandardMaterial({ color: 0xc28e50 }),
        new THREE.MeshStandardMaterial({ color: 0xc28e50 })
      ]
    );
    cfMesh.userData.caseFileObj = true;
    cfGroup.add(cfMesh);

    const tabColors = [0xdc2626, 0xeab308, 0x22c55e];
    tabColors.forEach((col, i) => {
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.014, 0.12),
        new THREE.MeshStandardMaterial({ color: col })
      );
      tab.position.set(0.29, 0.004, -0.18 + i * 0.17);
      tab.userData.caseFileObj = true;
      cfGroup.add(tab);
    });
    scene.add(cfGroup);
    this.caseFileObj = cfGroup;

    // Clickable 3D Mentor Help Tablet Stand on front-right desk corner!
    const tabTex = this.createHelpTabletTexture();
    const tabStand = new THREE.Group();
    tabStand.position.set(2.08, 0.28, 1.02);
    tabStand.rotation.y = -0.35;
    tabStand.rotation.x = -0.22;

    const tabScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.36, 0.04),
      [
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ map: tabTex, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      ]
    );
    tabScreen.userData.helpTabletObj = true;
    tabStand.add(tabScreen);

    const tabFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    tabFoot.position.set(0, -0.2, -0.02);
    tabFoot.userData.helpTabletObj = true;
    tabStand.add(tabFoot);
    scene.add(tabStand);
    this.helpTabletObj = tabStand;
  }

  private buildMonitorScreen(
    scene: THREE.Scene,
    sc: HardwareScenario,
    readyForPower: boolean,
    booted: boolean
  ): void {
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(-1.12, 0.9, -1.16);
    monitorGroup.rotation.y = 0.1;

    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.72, 12), bezelMat);
    stand.position.set(0, -0.5, -0.04);
    monitorGroup.add(stand);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 20), bezelMat);
    base.position.set(0, -0.82, -0.02);
    monitorGroup.add(base);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.12, 0.08), bezelMat);
    monitorGroup.add(frame);

    const scrCanvas = document.createElement("canvas");
    scrCanvas.width = 512;
    scrCanvas.height = 288;
    const ctx = scrCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = booted ? "#071a11" : "#0b1a2b";
      ctx.fillRect(0, 0, 512, 288);

      // Subtle CRT scanlines
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      for (let y = 0; y < 288; y += 6) ctx.fillRect(0, y, 512, 2);

      ctx.strokeStyle = booted ? "#22c55e" : readyForPower ? "#f59e0b" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 268);

      ctx.font = "bold 18px monospace";
      if (booted) {
        ctx.fillStyle = "#4ade80";
        ctx.fillText(`● SYSTEM ONLINE — CASE ${sc.case_id}`, 24, 48);
        ctx.font = "14px monospace";
        sc.monitor_boot_lines.forEach((line, idx) => {
          ctx.fillStyle = line.includes("FLAG{") ? "#fde047" : "#d1fae5";
          ctx.fillText(line.slice(0, 56), 24, 96 + idx * 38);
        });
      } else if (readyForPower) {
        ctx.fillStyle = "#fbbf24";
        ctx.fillText(
          getLang() === "en" ? "⚡ HARDWARE READY — FLIP POWER SWITCH!" : "⚡ HARDWARE READY — TEKAN SAKLAR POWER!",
          24,
          114
        );
        ctx.font = "14px monospace";
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(
          getLang() === "en" ? "All core components seated accurately." : "Semua komponen inti terpasang presisi.",
          24,
          154
        );
        ctx.fillText(
          getLang() === "en" ? "Click the red POWER switch on chassis or HUD!" : "Klik saklar merah pada casing 3D atau HUD!",
          24,
          184
        );
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.fillText("FORENSIC RECOVERY SYSTEM v4.2", 24, 58);
        ctx.font = "14px monospace";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText("Awaiting machine assembly...", 24, 96);
        ctx.fillStyle = "#38bdf8";
        ctx.fillText(
          getLang() === "en"
            ? `[ Case ${sc.case_id} · Seat ${sc.slots.length} core components ]`
            : `[ Case ${sc.case_id} · Pasang ${sc.slots.length} komponen inti ]`,
          24,
          134
        );
      }
    }

    const tex = new THREE.CanvasTexture(scrCanvas);
    this.monitorTexture = tex;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 1.0),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    screen.position.z = 0.045;
    monitorGroup.add(screen);

    scene.add(monitorGroup);
  }

  private buildScenarioStation(
    scene: THREE.Scene,
    sc: HardwareScenario,
    readyForPower: boolean,
    booted: boolean
  ): void {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x333740, roughness: 0.45, metalness: 0.5 });
    const pwrMat = new THREE.MeshStandardMaterial({
      color: booted ? 0x22c55e : 0xdc2626,
      emissive: booted ? 0x22c55e : 0x7f1d1d,
      emissiveIntensity: readyForPower || booted ? 1.0 : 0.35
    });
    this.powerButtonMat = pwrMat;

    if (sc.theme === "pc") {
      // Open flat PC chassis with Stencil Decal + 3 side fans + detailed Motherboard (CPU socket, 4 DIMM slots, VRM heatsink!)
      const caseFloor = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 1.76), steelMat);
      caseFloor.position.set(0.76, 0.12, 0.22);
      scene.add(caseFloor);

      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.48, 0.08), steelMat);
      wallBack.position.set(0.76, 0.32, -0.64);
      scene.add(wallBack);

      const stencilTex = this.createChassisStencilTexture();
      const wallFront = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.48, 0.08), [
        steelMat,
        steelMat,
        steelMat,
        steelMat,
        new THREE.MeshStandardMaterial({ map: stencilTex, roughness: 0.45, metalness: 0.4 }),
        steelMat
      ]);
      wallFront.position.set(0.76, 0.32, 1.08);
      scene.add(wallFront);

      const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 1.76), steelMat);
      wallRight.position.set(1.78, 0.32, 0.22);
      scene.add(wallRight);

      const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 1.76), steelMat);
      wallLeft.position.set(-0.26, 0.32, 0.22);
      scene.add(wallLeft);

      // Emerald Motherboard PCB with gold copper traces
      const moboTex = this.createMotherboardTexture();
      const mobo = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 1.24), [
        new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
        new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
        new THREE.MeshStandardMaterial({ map: moboTex, roughness: 0.42, metalness: 0.2 }),
        new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
        new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
        new THREE.MeshStandardMaterial({ color: 0x0f3d26 })
      ]);
      mobo.position.set(0.84, 0.17, 0.08);
      scene.add(mobo);

      // Raised Cream/Beige CPU Socket + 4 Parallel Cream DIMM Slots + Tall Black Finned VRM Heatsink!
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xe7e5d0, roughness: 0.55 });
      const cpuSock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), creamMat);
      cpuSock.position.set(0.68, 0.195, -0.24);
      scene.add(cpuSock);

      for (let d = 0; d < 4; d++) {
        const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 0.54), creamMat);
        dimm.position.set(1.11 + d * 0.046, 0.2, -0.24);
        scene.add(dimm);
      }

      // Tall black finned VRM heatsink on left of CPU socket
      const vrmMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
      for (let f = 0; f < 5; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.035), vrmMat);
        fin.position.set(0.36, 0.24, -0.42 + f * 0.09);
        scene.add(fin);
      }

      // Honeycomb PSU vent grill inside lower-left bay
      const ventTex = this.createPsuVentTexture();
      const psuGrill = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.4),
        new THREE.MeshStandardMaterial({ map: ventTex, roughness: 0.5, metalness: 0.4 })
      );
      psuGrill.rotation.x = -Math.PI / 2;
      psuGrill.position.set(0.08, 0.165, 0.58);
      scene.add(psuGrill);

      // 3 framed black square case fans along back wall!
      for (const fx of [0.22, 0.76, 1.3]) {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.36, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
        );
        frame.position.set(fx, 0.34, -0.57);
        scene.add(frame);

        const rotor = new THREE.Group();
        rotor.position.set(fx, 0.34, -0.53);
        rotor.userData.spinAxis = "z";
        const bMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });
        for (let i = 0; i < 6; i++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.015), bMat);
          b.rotation.z = (i / 6) * Math.PI;
          rotor.add(b);
        }
        scene.add(rotor);
        this.animatedFans.push(rotor);
      }

      // Iconic Bright Red Rocker Power Switch clearly visible & clickable on FRONT-LEFT exterior face!
      const pwrFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.22, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      pwrFrame.position.set(-0.04, 0.34, 1.12);
      scene.add(pwrFrame);

      const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.09), pwrMat);
      pwrBtn.position.set(-0.04, 0.34, 1.14);
      pwrBtn.userData.powerBtn = true;
      scene.add(pwrBtn);
      this.powerButtonMesh = pwrBtn;
    } else if (sc.theme === "rack") {
      for (const x of [0.02, 1.48]) {
        for (const z of [-0.46, 0.46]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.08), steelMat);
          post.position.set(x, 0.88, z);
          scene.add(post);
        }
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 1.02), steelMat);
      roof.position.set(0.75, 1.72, 0);
      scene.add(roof);

      const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 18), pwrMat);
      pwrBtn.position.set(1.42, 1.78, 0.42);
      pwrBtn.userData.powerBtn = true;
      scene.add(pwrBtn);
      this.powerButtonMesh = pwrBtn;
    } else {
      const padColor = sc.theme === "forensics" ? 0x1e3a5f : 0x1e293b;
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(2.18, 0.04, 1.58),
        new THREE.MeshStandardMaterial({ color: padColor, roughness: 0.65 })
      );
      pad.position.set(0.55, 0.1, 0.05);
      scene.add(pad);

      const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), pwrMat);
      pwrBtn.position.set(1.52, 0.16, 0.72);
      pwrBtn.userData.powerBtn = true;
      scene.add(pwrBtn);
      this.powerButtonMesh = pwrBtn;
    }
  }

  private buildDeskParts(scene: THREE.Scene, sc: HardwareScenario): void {
    for (const part of sc.parts) {
      if (sc.slots.some((s) => s.installed_part === part.id)) continue;
      const isSelected = part.id === this.selectedPartId;
      const group = this.buildSculptedPart(part, isSelected, false);
      group.position.set(part.desk_pos[0], part.desk_pos[1], part.desk_pos[2]);
      scene.add(group);
      this.deskPartVisuals.push({ part, group, baseY: part.desk_pos[1] });
    }
  }

  private buildSlotVisual(
    slot: HardwareSlot,
    installedPart: HardwarePart | null,
    booted: boolean
  ): SlotVisual {
    const group = new THREE.Group();
    group.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);

    const [sx, sy, sz] = slot.size;
    const isInstalled = installedPart !== null;

    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const fillMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(slot.accent_hex),
      transparent: true,
      opacity: isInstalled ? 0.0 : 0.24,
      roughness: 0.5
    });

    const hitMesh = new THREE.Mesh(geo, fillMat);
    hitMesh.userData.slotId = slot.id;
    group.add(hitMesh);

    if (installedPart) {
      // Render the ACTUAL sculpted 3D hardware model right inside the installed slot!
      const installedSculpt = this.buildSculptedPart(installedPart, false, true);
      if (installedPart.id === "ram-ddr5") {
        installedSculpt.rotation.y = Math.PI / 2;
        installedSculpt.rotation.x = Math.PI / 2;
      }
      group.add(installedSculpt);
    }

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: isInstalled ? (booted ? 0x22c55e : 0x94a3b8) : new THREE.Color(slot.accent_hex)
      })
    );
    group.add(wire);

    return { slot, group, hitMesh, fillMat };
  }

  private bindCanvasEvents(canvas: HTMLCanvasElement, onHelpTrigger: () => void): void {
    this.canvasAbort?.abort();
    const ac = new AbortController();
    this.canvasAbort = ac;
    let downX = 0;
    let downY = 0;

    canvas.addEventListener(
      "pointerdown",
      (ev) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = ev.clientX;
        this.lastY = ev.clientY;
        downX = ev.clientX;
        downY = ev.clientY;
      },
      { signal: ac.signal }
    );

    window.addEventListener(
      "pointerup",
      () => {
        this.isDragging = false;
      },
      { signal: ac.signal }
    );

    canvas.addEventListener(
      "pointermove",
      (ev) => {
        this.updatePointerFromClient(canvas, ev.clientX, ev.clientY);

        if (this.isDragging) {
          const dx = ev.clientX - this.lastX;
          const dy = ev.clientY - this.lastY;
          if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 7) {
            this.dragMoved = true;
          }
          if (this.dragMoved) {
            this.azimuth -= dx * 0.008;
            this.polar = Math.max(0.35, Math.min(1.42, this.polar - dy * 0.008));
          }
          this.lastX = ev.clientX;
          this.lastY = ev.clientY;
          return;
        }

        this.updateHover(canvas);
      },
      { signal: ac.signal }
    );

    canvas.addEventListener(
      "click",
      (ev) => {
        if (this.dragMoved) return;
        // Always perform a fresh raycast at the exact click coordinates (works reliably on mouse + touchpad!)
        this.updatePointerFromClient(canvas, ev.clientX, ev.clientY);
        const hit = this.raycastAtPointer();
        this.hoveredInfo = hit;
        if (!hit) return;

        if (hit.kind === "part") {
          this.selectPart(hit.id);
        } else if (hit.kind === "slot") {
          this.tryInstallSlot(hit.id);
        } else if (hit.kind === "power") {
          this.triggerPowerOn();
        } else if (hit.kind === "casefile") {
          sfx.playClick();
          this.showCaseFile = true;
          this.renderShell();
        } else if (hit.kind === "helptablet") {
          onHelpTrigger();
        }
      },
      { signal: ac.signal }
    );

    canvas.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        this.targetRadius = Math.max(2.6, Math.min(8.2, this.targetRadius + ev.deltaY * 0.004));
      },
      { passive: false, signal: ac.signal }
    );
  }

  private updatePointerFromClient(canvas: HTMLCanvasElement, clientX: number, clientY: number): void {
    const rect = canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastAtPointer(): { kind: "slot" | "part" | "power" | "casefile" | "helptablet"; id: string } | null {
    if (!this.camera) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const targets: THREE.Object3D[] = [
      ...this.deskPartVisuals.map((v) => v.group),
      ...this.slotVisuals.map((v) => v.hitMesh),
      ...(this.powerButtonMesh ? [this.powerButtonMesh] : []),
      ...(this.caseFileObj ? [this.caseFileObj] : []),
      ...(this.helpTabletObj ? [this.helpTabletObj] : [])
    ];
    const hits = this.raycaster.intersectObjects(targets, true);
    const hitObj = hits[0]?.object;

    if (hitObj?.userData?.powerBtn) {
      return { kind: "power", id: "power" };
    }
    if (hitObj?.userData?.caseFileObj) {
      return { kind: "casefile", id: "casefile" };
    }
    if (hitObj?.userData?.helpTabletObj) {
      return { kind: "helptablet", id: "helptablet" };
    }
    if (typeof hitObj?.userData?.partId === "string") {
      return { kind: "part", id: hitObj.userData.partId };
    }
    if (typeof hitObj?.userData?.slotId === "string") {
      return { kind: "slot", id: hitObj.userData.slotId };
    }
    return null;
  }

  private updateHover(canvas: HTMLCanvasElement): void {
    const next = this.raycastAtPointer();

    this.hoveredInfo = next;
    canvas.style.cursor = next ? "pointer" : "grab";

    for (const vis of this.slotVisuals) {
      const isHit = next?.kind === "slot" && next.id === vis.slot.id;
      if (vis.slot.installed_part === null) {
        vis.fillMat.opacity = isHit ? 0.56 : 0.24;
      }
    }

    if (this.hudEl) {
      if (!next) {
        this.hudEl.textContent = t(
          "CLICK any 3D part on the bench to zoom-inspect & select · CLICK a glowing slot to install · DRAG to orbit 360°",
          "KLIK komponen 3D di meja untuk zoom inspeksi & pilih · KLIK slot casing untuk pasang · DRAG putar 360°"
        );
      } else if (next.kind === "power") {
        this.hudEl.textContent = t(
          "⚡ RED POWER SWITCH — Click to power on the system & boot the 3D monitor!",
          "⚡ SAKLAR POWER MERAH — Klik untuk menyalakan sistem & booting monitor 3D!"
        );
      } else if (next.kind === "casefile") {
        this.hudEl.textContent = t(
          "📁 CLASSIFIED CASE FILE — Click to open Briefing & Parts Checklist!",
          "📁 MAP CASE FILE CLASSIFIED — Klik untuk membuka Dossier & Daftar Parts!"
        );
      } else if (next.kind === "helptablet") {
        this.hudEl.textContent = t(
          "💡 MENTOR TABLET — Click to ask your Senior Mentor for the next step!",
          "💡 TABLET MENTOR — Klik untuk meminta bantuan langkah berikutnya!"
        );
      } else if (next.kind === "part") {
        const p = this.deskPartVisuals.find((v) => v.part.id === next.id)?.part;
        this.hudEl.textContent = p
          ? `🔍 ${t("CLICK TO INSPECT & SELECT:", "KLIK ZOOM INSPEKSI & PILIH:")} ${p.label} — ${p.analogy}`
          : t("Click to select component", "Klik untuk memilih komponen");
      } else {
        const s = this.slotVisuals.find((v) => v.slot.id === next.id)?.slot;
        this.hudEl.textContent = s
          ? s.installed_part
            ? `✓ ${t("SEATED:", "TERPASANG:")} ${s.label} (${t("click to inspect", "klik inspeksi")})`
            : this.selectedPartId
              ? `${t("CLICK TO INSTALL", "KLIK PASANG")} '${this.selectedPartId}' -> ${s.label}`
              : `SLOT: ${s.label} — ${s.hint}`
          : "";
      }
    }
  }

  private updateCameraPosition(): void {
    if (!this.camera) return;
    const x = this.lookAtCur.x + this.radius * Math.sin(this.polar) * Math.sin(this.azimuth);
    const y = this.lookAtCur.y + this.radius * Math.cos(this.polar);
    const z = this.lookAtCur.z + this.radius * Math.sin(this.polar) * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.lookAtCur);
  }

  private disposeThree(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.monitorTexture) {
      this.monitorTexture.dispose();
      this.monitorTexture = null;
    }
    for (const tex of this.proceduralTextures) {
      tex.dispose();
    }
    this.proceduralTextures = [];
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    if (this.canvasAbort) {
      this.canvasAbort.abort();
      this.canvasAbort = null;
    }
    this.scene = null;
    this.camera = null;
    this.slotVisuals = [];
    this.deskPartVisuals = [];
    this.animatedFans = [];
    this.rackLeds = [];
    this.caseFileObj = null;
    this.helpTabletObj = null;
  }
}

function shortScenarioLabel(id: string): string {
  switch (id) {
    case "pc-desktop":
      return t("1. Cold Boot PC 3D (7+3)", "1. Cold Boot PC 3D (7+3)");
    case "office-network":
      return t("2. Office Network", "2. Jaringan Kantor");
    case "server-rack":
      return t("3. 4U Server Rack", "3. Server Rack 4U");
    case "forensics-lab":
      return t("4. Disk Forensics", "4. Forensik Disk");
    default:
      return id;
  }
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
