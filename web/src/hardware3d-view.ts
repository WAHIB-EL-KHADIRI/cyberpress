import * as THREE from "three";

import { sfx } from "./sfx";
import type { HardwarePart, HardwareScenario, HardwareSlot, SlotValidationResult } from "./types";

interface SlotVisual {
  slot: HardwareSlot;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  fillMat: THREE.MeshStandardMaterial;
  ledMat: THREE.MeshStandardMaterial;
}

interface DeskPartVisual {
  part: HardwarePart;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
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
  private isFullscreen = false;
  private onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult;
  private onPowerOn: (scenarioId: string) => SlotValidationResult;

  // Three.js runtime state
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private slotVisuals: SlotVisual[] = [];
  private deskPartVisuals: DeskPartVisual[] = [];
  private powerButtonMesh: THREE.Mesh | null = null;
  private powerButtonMat: THREE.MeshStandardMaterial | null = null;
  private caseFileMesh: THREE.Mesh | null = null;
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
  private azimuth = 0.08;
  private polar = 0.96;
  private radius = 5.2;
  private hoveredInfo: { kind: "slot" | "part" | "power" | "casefile"; id: string } | null = null;
  private hudEl: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult,
    onPowerOn: (scenarioId: string) => SlotValidationResult
  ) {
    this.container = container;
    this.onInstall = onInstall;
    this.onPowerOn = onPowerOn;
  }

  setActiveScenario(scenarioId: string): void {
    if (this.scenarios.some((s) => s.id === scenarioId)) {
      this.activeScenarioId = scenarioId;
      this.selectedPartId = null;
      this.inspectedPart = null;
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
            ${installed ? "disabled" : ""}
          >
            <div class="hw-part-top">
              <span class="hw-part-swatch" style="background:${p.color_hex}"></span>
              <span class="hw-part-cat">${escapeHtml(p.is_decoy ? "PERIKSA FUNGSI" : p.category)}</span>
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
          <button type="button" class="hw-slot-chip ${filled ? "filled" : ""}" data-slot="${slot.id}" ${filled ? "disabled" : ""}>
            <span class="slot-dot" style="background:${filled ? "#22c55e" : slot.accent_hex}"></span>
            <span>${escapeHtml(slot.label)}</span>
            <small>${filled ? "TERPASANG" : "KLIK PASANG"}</small>
          </button>`;
      })
      .join("");

    const caseFileModalHtml = this.showCaseFile
      ? `
        <div class="cf-overlay" id="cf-overlay">
          <div class="cf-dossier" role="dialog" aria-label="Case File ${escapeAttr(sc.case_id)}">
            <div class="cf-tabs">
              <button type="button" class="cf-tab ${this.caseFileTab === "briefing" ? "active" : ""}" data-cftab="briefing">
                Case File (${escapeHtml(sc.case_id)})
              </button>
              <button type="button" class="cf-tab ${this.caseFileTab === "parts" ? "active" : ""}" data-cftab="parts">
                Parts &amp; Function (${sc.parts.length} Objek)
              </button>
              <button type="button" class="cf-close" id="cf-close">TUTUP ✕</button>
            </div>
            <div class="cf-body">
              ${
                this.caseFileTab === "briefing"
                  ? `<div class="cf-stamp">CASE FILE — ${escapeHtml(sc.case_id)} · CONFIDENTIAL STUDY LAB</div>
                     <h4>${escapeHtml(sc.title)}</h4>
                     <p class="cf-narrative">${escapeHtml(sc.briefing)}</p>
                     <div class="cf-steps">
                       <strong>Prosedur Cold Boot:</strong>
                       <ol>
                         <li>Klik komponen di atas meja 3D (kiri) untuk inspeksi &amp; memilihnya (atau klik map <strong>Case File 3D</strong> di pojok meja!).</li>
                         <li>Hindari komponen <strong>jebakan (decoy)</strong> — baca tab <em>Parts &amp; Function</em>!</li>
                         <li>Klik kotak slot bercahaya di dalam casing/rak 3D untuk memasangnya.</li>
                         <li>Setelah semua <strong>${sc.slots.length}/${sc.slots.length} komponen inti</strong> terpasang, klik <strong>Tombol POWER Merah</strong> agar monitor 3D booting!</li>
                       </ol>
                     </div>`
                  : `<div class="cf-stamp">PARTS &amp; FUNCTION REFERENCE — HATI-HATI DECOY!</div>
                     <div class="cf-parts-list">
                       ${sc.parts
                         .map(
                           (p) => `
                           <div class="cf-part-row">
                             <div class="cf-part-name">
                               <span class="hw-part-swatch" style="background:${p.color_hex}"></span>
                               <strong>${escapeHtml(p.label)}</strong>
                               <span class="cf-cat">${escapeHtml(p.category)}</span>
                             </div>
                             <div><strong>Fungsi:</strong> ${escapeHtml(p.function_desc)}</div>
                             <div><strong>Posisi:</strong> ${escapeHtml(p.position_desc)}</div>
                           </div>`
                         )
                         .join("")}
                     </div>`
              }
            </div>
          </div>
        </div>`
      : "";

    const inspectBanner = this.inspectedPart
      ? `<div class="cb-inspect-card">
           <strong>INSPEKSI: ${escapeHtml(this.inspectedPart.label)}</strong>
           <span>${escapeHtml(this.inspectedPart.function_desc)}</span>
         </div>`
      : "";

    const centerCounterHtml = booted
      ? `<span class="cb-counter done">✓ POWER ON · BOOTING BERHASIL</span>`
      : readyForPower
        ? `<button type="button" class="cb-power-cta" id="cb-power-btn">⚡ NYALAKAN POWER (${installedCount}/${sc.slots.length})</button>`
        : `<span class="cb-counter">${installedCount} / ${sc.slots.length} Komponen Terpasang</span>`;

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
              <button type="button" class="cb-hud-btn" id="cb-help">💡 Minta Bantuan</button>
            </div>
            <div class="cb-hud-center">${centerCounterHtml}</div>
            <div class="cb-hud-right">
              <button type="button" class="cb-hud-btn" id="cb-sfx" title="Efek suara">${sfx.enabled ? "🔊" : "🔇"}</button>
              <button type="button" class="cb-hud-btn" id="cb-autorotate">${this.autoRotate ? "⏸" : "↻"}</button>
              <button type="button" class="cb-hud-btn" id="cb-resetcam" title="Reset kamera">🎯</button>
              <button type="button" class="cb-hud-btn" id="cb-fullscreen" title="Mode Layar Penuh">${this.isFullscreen ? "⤢ KELUAR" : "⛶ FULL"}</button>
            </div>
          </div>

          <div class="hw3d-canvas-wrap ${this.isFullscreen ? "tall" : ""}" id="hw3d-canvas-wrap"></div>

          <div class="cb-bottom-overlay">
            <div class="cb-micro-prompt" id="hw3d-hud">
              KLIK komponen / Map Case File 3D di meja · KLIK slot di casing PCB untuk pasang · DRAG putar 360°
            </div>
            <div class="cb-intercom ${this.lastFeedbackOk ? "ok" : "err"}">
              <span class="cb-intercom-dot"></span>
              <span>${escapeHtml(this.intercomText || sc.intercom_start)}</span>
            </div>
          </div>
          ${caseFileModalHtml}
        </div>

        ${inspectBanner}

        <div class="hw-section-label">KOMPONEN DI MEJA (TERMASUK JEBAKAN / DECOY — BACA CASE FILE!)</div>
        <div class="hw-parts-grid">${partsHtml}</div>

        <div class="hw-section-label">SLOT TARGET (KLIK LANGSUNG DI MODEL 3D ATAU TOMBOL CEPAT DI BAWAH)</div>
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
        const nextSc = this.scenarios.find((s) => s.id === this.activeScenarioId);
        this.intercomText = nextSc?.intercom_start ?? "";
        this.lastFeedbackOk = true;
        this.azimuth = 0.08;
        this.polar = 0.96;
        this.radius = 5.2;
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

    this.container.querySelector("#cb-help")?.addEventListener("click", () => {
      sfx.playClick();
      const missing = sc.slots.find((s) => s.installed_part === null);
      if (missing) {
        this.intercomText = `Mentor via Interkom: Coba cari komponen untuk '${missing.label}'! Petunjuk: ${missing.hint}`;
      } else if (!sc.powered_on) {
        this.intercomText = "Mentor via Interkom: Semua komponen inti sudah terpasang! Klik tombol ⚡ NYALAKAN POWER atau tombol POWER merah pada casing 3D!";
      } else {
        this.intercomText = sc.intercom_complete;
      }
      this.lastFeedbackOk = true;
      this.updateIntercomUi();
    });

    this.container.querySelector("#cb-power-btn")?.addEventListener("click", () => {
      this.triggerPowerOn();
    });

    this.container.querySelector("#cb-sfx")?.addEventListener("click", () => {
      sfx.enabled = !sfx.enabled;
      if (sfx.enabled) sfx.playClick();
      this.renderShell();
    });

    this.container.querySelector("#cb-autorotate")?.addEventListener("click", () => {
      this.autoRotate = !this.autoRotate;
      this.renderShell();
    });

    this.container.querySelector("#cb-resetcam")?.addEventListener("click", () => {
      this.azimuth = 0.08;
      this.polar = 0.96;
      this.radius = 5.2;
      this.updateCameraPosition();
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
      this.mountThreeScene(wrap, sc, readyForPower, booted);
    }
  }

  private selectPart(partId: string): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;
    if (sc.slots.some((s) => s.installed_part === partId)) return;
    const part = sc.parts.find((p) => p.id === partId) ?? null;
    this.selectedPartId = partId;
    this.inspectedPart = part;
    sfx.playClick();
    this.intercomText = part
      ? `Inspeksi '${part.label}': ${part.analogy} — Sekarang klik slot yang cocok di casing 3D!`
      : "Komponen dipilih.";
    this.lastFeedbackOk = true;
    this.renderShell();
  }

  private tryInstallSlot(slotId: string): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;

    if (!this.selectedPartId) {
      const slot = sc.slots.find((s) => s.id === slotId);
      sfx.playClick();
      this.intercomText = slot
        ? `Inspeksi Slot '${slot.label}': ${slot.hint} (Pilih komponen dulu di meja kiri!)`
        : "Pilih komponen dulu di atas meja kiri!";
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

  private createMotherboardTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#104c30";
      ctx.fillRect(0, 0, 512, 512);

      // Fine fiberglass weave grid
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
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

      // Gold/copper high-speed PCB data bus traces
      ctx.strokeStyle = "#d4a64a";
      ctx.lineWidth = 2.5;
      for (let t = 0; t < 14; t++) {
        const y = 48 + t * 28;
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(140 + (t % 3) * 26, y);
        ctx.lineTo(168 + (t % 3) * 26, y + 18);
        ctx.lineTo(484, y + 18);
        ctx.stroke();
      }

      // Vertical PCIe & DIMM copper traces
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 2;
      for (let x = 70; x < 460; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 30);
        ctx.lineTo(x, 480);
        ctx.stroke();
      }

      // Silver solder vias & mounting holes
      const holes = [
        [24, 24],
        [488, 24],
        [24, 488],
        [488, 488],
        [256, 24],
        [256, 488]
      ];
      for (const [hx, hy] of holes) {
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.arc(hx, hy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // SMD capacitor rings
      ctx.fillStyle = "#e2e8f0";
      for (let i = 0; i < 24; i++) {
        const cx = 56 + ((i * 59) % 400);
        const cy = 62 + Math.floor(i / 6) * 105;
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // White PCB Silkscreen branding
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 20px monospace";
      ctx.fillText("SIBERPRESS AM5-PRO v3.0", 42, 462);
      ctx.font = "13px monospace";
      ctx.fillStyle = "#94f2c2";
      ctx.fillText("PCIe 5.0 · DDR5 DUAL · RUST-VERIFIED PCB", 42, 484);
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
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, 512, 192);

      // Subtle cyan mechanical key backlight
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 504, 184);

      const rows = 5;
      const cols = 14;
      const kw = 31;
      const kh = 28;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 4 && c >= 4 && c <= 8) continue;
          const x = 16 + c * 34;
          const y = 16 + r * 33;
          ctx.fillStyle = r === 0 && c === 0 ? "#dd2c1e" : "#1f2937";
          ctx.fillRect(x, y, kw, kh);
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, kw, kh);
        }
      }
      // Spacebar
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(152, 148, 166, 28);
      ctx.strokeStyle = "#38bdf8";
      ctx.strokeRect(152, 148, 166, 28);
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
      ctx.fillStyle = "#e8d3a2";
      ctx.fillRect(0, 0, 256, 320);

      // Folder tab & edge border
      ctx.fillStyle = "#d4b87c";
      ctx.fillRect(0, 0, 128, 28);
      ctx.strokeStyle = "#7c5f2b";
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 28, 244, 286);

      // Red archival CONFIDENTIAL stamp
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 62, 196, 48);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 22px monospace";
      ctx.fillText("CASE FILE", 64, 94);

      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 18px monospace";
      ctx.fillText(caseId.slice(0, 14), 34, 154);

      ctx.font = "13px monospace";
      ctx.fillStyle = "#475569";
      ctx.fillText("SIBERPRESS LAB", 34, 186);
      ctx.fillText("KLIK BUKA DOSSIER", 34, 214);

      for (let y = 244; y <= 284; y += 16) {
        ctx.fillStyle = "#947a47";
        ctx.fillRect(34, y, 184, 3);
      }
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

  private mountThreeScene(
    wrap: HTMLElement,
    sc: HardwareScenario,
    readyForPower: boolean,
    booted: boolean
  ): void {
    try {
      const width = Math.max(280, wrap.clientWidth || 620);
      const height = Math.max(260, wrap.clientHeight || 340);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.setClearColor(0x1f2d3d, 1);
      renderer.domElement.className = "hw3d-canvas";
      wrap.innerHTML = "";
      wrap.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x1f2d3d, 9.5, 22);

      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 45);
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.updateCameraPosition();

      // Clean bright forensics studio lighting (Cold Boot aesthetic!)
      scene.add(new THREE.AmbientLight(0xf1f5f9, 0.85));
      const overhead = new THREE.DirectionalLight(0xffffff, 1.25);
      overhead.position.set(2.5, 7.5, 4.0);
      scene.add(overhead);

      const coolRim = new THREE.DirectionalLight(0x60a5fa, 0.45);
      coolRim.position.set(-5.0, 4.0, -3.5);
      scene.add(coolRim);

      this.slotVisuals = [];
      this.deskPartVisuals = [];
      this.animatedFans = [];
      this.rackLeds = [];
      this.powerButtonMesh = null;
      this.powerButtonMat = null;
      this.caseFileMesh = null;

      this.buildLabRoomEnvironment(scene, sc);
      this.buildMonitorScreen(scene, sc, readyForPower, booted);
      this.buildScenarioStation(scene, sc, readyForPower, booted);
      this.buildDeskParts(scene, sc);

      for (const slot of sc.slots) {
        const part = sc.parts.find((p) => p.id === slot.installed_part);
        const vis = this.buildSlotMesh(slot, part?.color_hex ?? null, booted);
        scene.add(vis.group);
        this.slotVisuals.push(vis);
      }

      this.bindCanvasEvents(renderer.domElement);

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(wrap);

      const animate = () => {
        this.rafId = requestAnimationFrame(animate);
        const t = performance.now() * 0.001;

        if (this.autoRotate && !this.isDragging) {
          this.azimuth += 0.004;
          this.updateCameraPosition();
        }

        const fanSpeed = booted ? 0.24 : readyForPower ? 0.03 : 0.0;
        for (const fan of this.animatedFans) {
          fan.rotation.z += fanSpeed;
        }

        for (const dp of this.deskPartVisuals) {
          const isSel = dp.part.id === this.selectedPartId;
          dp.group.position.y = isSel ? dp.baseY + 0.16 + Math.sin(t * 5) * 0.035 : dp.baseY;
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
            this.powerButtonMat.color.setHex(0x991b1b);
            this.powerButtonMat.emissive.setHex(0x450a0a);
            this.powerButtonMat.emissiveIntensity = 0.25;
          }
        }

        this.rackLeds.forEach((mat, idx) => {
          mat.emissiveIntensity = 0.4 + 0.6 * Math.abs(Math.sin(t * (1.8 + idx * 0.6)));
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
      new THREE.MeshStandardMaterial({ color: 0x2c4257, roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.15;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 0.2), wallMat);
    backWall.position.set(0, 2.0, -4.6);
    scene.add(backWall);

    const rackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 3.6, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 })
    );
    rackFrame.position.set(0.1, 0.9, -4.15);
    scene.add(rackFrame);

    for (let i = 0; i < 6; i++) {
      const ledColor = i % 3 === 0 ? 0x22c55e : i % 3 === 1 ? 0x38bdf8 : 0xf59e0b;
      const ledMat = new THREE.MeshStandardMaterial({
        color: ledColor,
        emissive: ledColor,
        emissiveIntensity: 0.8
      });
      this.rackLeds.push(ledMat);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), ledMat);
      led.position.set(-0.55 + (i % 2) * 1.0, 2.1 - i * 0.35, -3.72);
      scene.add(led);
    }

    const cabMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const leftCab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 5.2), cabMat);
    leftCab.position.set(-4.8, -0.25, -1.6);
    scene.add(leftCab);

    // Wide bright anti-static workbench tabletop
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 0.16, 2.75),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.08 })
    );
    deskTop.position.set(-0.2, 0.0, 0.14);
    scene.add(deskTop);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(5.12, 0.12, 2.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
    );
    trim.position.set(-0.2, -0.05, 0.14);
    scene.add(trim);

    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.01, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
    );
    divider.position.set(-0.46, 0.09, 0.05);
    scene.add(divider);

    // Procedural PBR 3D Mechanical Keyboard + Mouse on front-left workbench edge
    const kbTex = this.createKeyboardTexture();
    const kbBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.055, 0.42),
      [
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
      ]
    );
    kbBody.position.set(-1.26, 0.11, 1.18);
    kbBody.rotation.y = 0.05;
    scene.add(kbBody);

    // 3D Optical Mouse next to keyboard
    const mouseBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.055, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.35 })
    );
    mouseBody.position.set(-0.48, 0.11, 1.18);
    scene.add(mouseBody);

    const mouseWheel = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.02, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
    );
    mouseWheel.position.set(-0.48, 0.14, 1.11);
    scene.add(mouseWheel);

    // Clickable 3D Archival Manila CASE FILE Folder on upper-left corner of desk!
    const cfTex = this.createCaseFileTexture(sc.case_id);
    const cfMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.035, 0.72),
      [
        new THREE.MeshStandardMaterial({ color: 0xd4b87c }),
        new THREE.MeshStandardMaterial({ color: 0xd4b87c }),
        new THREE.MeshStandardMaterial({ map: cfTex, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0xd4b87c }),
        new THREE.MeshStandardMaterial({ color: 0xd4b87c }),
        new THREE.MeshStandardMaterial({ color: 0xd4b87c })
      ]
    );
    cfMesh.position.set(-2.12, 0.1, -0.82);
    cfMesh.rotation.y = -0.18;
    cfMesh.userData.caseFileObj = true;
    scene.add(cfMesh);
    this.caseFileMesh = cfMesh;

    // Braided Power & DisplayPort Cables connecting monitor and PC chassis cleanly
    const cableCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.12, -0.94),
      new THREE.Vector3(-0.35, 0.11, -1.06),
      new THREE.Vector3(0.28, 0.14, -0.86),
      new THREE.Vector3(0.68, 0.18, -0.66)
    ]);
    const cable1 = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve1, 18, 0.022, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    scene.add(cable1);

    const lanCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.52, 0.16, -0.66),
      new THREE.Vector3(1.82, 0.12, -1.02),
      new THREE.Vector3(2.15, 0.06, -1.2)
    ]);
    const lanCable = new THREE.Mesh(
      new THREE.TubeGeometry(lanCurve, 14, 0.02, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x004cff, roughness: 0.5 })
    );
    scene.add(lanCable);
  }

  private buildMonitorScreen(
    scene: THREE.Scene,
    sc: HardwareScenario,
    readyForPower: boolean,
    booted: boolean
  ): void {
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(-0.78, 0.82, -0.92);
    monitorGroup.rotation.y = 0.14;

    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.65, 12), bezelMat);
    stand.position.set(0, -0.45, -0.04);
    monitorGroup.add(stand);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.35), bezelMat);
    base.position.set(0, -0.74, -0.02);
    monitorGroup.add(base);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.04, 0.08), bezelMat);
    monitorGroup.add(frame);

    const scrCanvas = document.createElement("canvas");
    scrCanvas.width = 512;
    scrCanvas.height = 288;
    const ctx = scrCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = booted ? "#071a11" : "#0b0f17";
      ctx.fillRect(0, 0, 512, 288);

      ctx.strokeStyle = booted ? "#22c55e" : readyForPower ? "#f59e0b" : "#334155";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 268);

      ctx.font = "bold 18px monospace";
      if (booted) {
        ctx.fillStyle = "#4ade80";
        ctx.fillText(`● SYSTEM ONLINE — CASE ${sc.case_id}`, 26, 48);
        ctx.font = "14px monospace";
        sc.monitor_boot_lines.forEach((line, idx) => {
          ctx.fillStyle = line.includes("FLAG{") ? "#fde047" : "#d1fae5";
          ctx.fillText(line.slice(0, 56), 26, 95 + idx * 38);
        });
      } else if (readyForPower) {
        ctx.fillStyle = "#fbbf24";
        ctx.fillText("⚡ HARDWARE READY — TEKAN POWER!", 26, 118);
        ctx.font = "14px monospace";
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("Semua komponen inti terpasang presisi.", 26, 158);
        ctx.fillText("Klik tombol POWER merah pada casing/HUD!", 26, 186);
      } else {
        ctx.fillStyle = "#94a3b8";
        ctx.fillText("NO SIGNAL — COLD BOOT STANDBY", 26, 122);
        ctx.font = "14px monospace";
        ctx.fillStyle = "#64748b";
        ctx.fillText(`Case ${sc.case_id} · Pasang komponen inti di kanan.`, 26, 162);
      }
    }

    const tex = new THREE.CanvasTexture(scrCanvas);
    this.monitorTexture = tex;
    const screenMat = new THREE.MeshBasicMaterial({ map: tex });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.92), screenMat);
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
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.45, metalness: 0.55 });
    const pwrMat = new THREE.MeshStandardMaterial({
      color: booted ? 0x22c55e : 0xdc2626,
      emissive: booted ? 0x22c55e : 0x7f1d1d,
      emissiveIntensity: readyForPower || booted ? 1.0 : 0.25
    });
    this.powerButtonMat = pwrMat;

    if (sc.theme === "pc") {
      const caseFloor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 1.72), steelMat);
      caseFloor.position.set(0.74, 0.12, 0.18);
      scene.add(caseFloor);

      const wallBack = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 0.08), steelMat);
      wallBack.position.set(0.74, 0.3, -0.66);
      scene.add(wallBack);

      const wallFront = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 0.08), steelMat);
      wallFront.position.set(0.74, 0.3, 1.02);
      scene.add(wallFront);

      const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.72), steelMat);
      wallRight.position.set(1.71, 0.3, 0.18);
      scene.add(wallRight);

      const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.72), steelMat);
      wallLeft.position.set(-0.23, 0.3, 0.18);
      scene.add(wallLeft);

      // Emerald Copper-Trace Procedural PBR Motherboard PCB!
      const moboTex = this.createMotherboardTexture();
      const mobo = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.04, 1.36),
        [
          new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
          new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
          new THREE.MeshStandardMaterial({ map: moboTex, roughness: 0.45, metalness: 0.2 }),
          new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
          new THREE.MeshStandardMaterial({ color: 0x0f3d26 }),
          new THREE.MeshStandardMaterial({ color: 0x0f3d26 })
        ]
      );
      mobo.position.set(0.84, 0.17, 0.12);
      scene.add(mobo);

      // Honeycomb PSU vent grill inside lower-left bay
      const ventTex = this.createPsuVentTexture();
      const psuGrill = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.36),
        new THREE.MeshStandardMaterial({ map: ventTex, roughness: 0.5, metalness: 0.4 })
      );
      psuGrill.rotation.x = -Math.PI / 2;
      psuGrill.position.set(0.02, 0.165, 0.68);
      scene.add(psuGrill);

      for (const fx of [0.22, 0.74, 1.26]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.16, 0.025, 8, 20),
          new THREE.MeshStandardMaterial({
            color: booted ? 0x22c55e : 0x475569,
            emissive: booted ? 0x16a34a : 0x000000,
            emissiveIntensity: 0.7
          })
        );
        ring.position.set(fx, 0.33, -0.6);
        scene.add(ring);

        const blades = new THREE.Group();
        blades.position.set(fx, 0.33, -0.59);
        const bGeo = new THREE.BoxGeometry(0.26, 0.05, 0.015);
        const bMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
        const b1 = new THREE.Mesh(bGeo, bMat);
        const b2 = new THREE.Mesh(bGeo, bMat);
        b2.rotation.z = Math.PI / 2;
        blades.add(b1, b2);
        scene.add(blades);
        this.animatedFans.push(blades);
      }

      const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 18), pwrMat);
      pwrBtn.position.set(-0.23, 0.54, 0.85);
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
        new THREE.BoxGeometry(2.15, 0.04, 1.55),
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

      const group = new THREE.Group();
      group.position.set(part.desk_pos[0], part.desk_pos[1], part.desk_pos[2]);

      const [dx, dy, dz] = part.desk_size;
      const geo = new THREE.BoxGeometry(dx, dy, dz);
      const isSelected = part.id === this.selectedPartId;
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color_hex),
        roughness: 0.35,
        metalness: 0.35,
        emissive: isSelected ? new THREE.Color(0x004cff) : new THREE.Color(0x000000),
        emissiveIntensity: isSelected ? 0.45 : 0
      });
      const hitMesh = new THREE.Mesh(geo, mat);
      hitMesh.userData.partId = part.id;
      group.add(hitMesh);

      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: isSelected ? 0x38bdf8 : 0x0f172a })
      );
      group.add(wire);

      scene.add(group);
      this.deskPartVisuals.push({ part, group, hitMesh, baseY: part.desk_pos[1] });
    }
  }

  private buildSlotMesh(
    slot: HardwareSlot,
    installedColor: string | null,
    booted: boolean
  ): SlotVisual {
    const group = new THREE.Group();
    group.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);

    const [sx, sy, sz] = slot.size;
    const isInstalled = installedColor !== null;

    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const fillMat = isInstalled
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(installedColor),
          roughness: 0.3,
          metalness: 0.48
        })
      : new THREE.MeshStandardMaterial({
          color: new THREE.Color(slot.accent_hex),
          transparent: true,
          opacity: 0.28,
          roughness: 0.5
        });

    const hitMesh = new THREE.Mesh(geo, fillMat);
    hitMesh.userData.slotId = slot.id;
    group.add(hitMesh);

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: isInstalled ? (booted ? 0x22c55e : 0xf8fafc) : new THREE.Color(slot.accent_hex)
      })
    );
    group.add(wire);

    const ledMat = new THREE.MeshStandardMaterial({
      color: isInstalled ? 0x22c55e : new THREE.Color(slot.accent_hex),
      emissive: isInstalled ? 0x22c55e : new THREE.Color(slot.accent_hex),
      emissiveIntensity: isInstalled ? 1.1 : 0.4
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(Math.min(sx * 0.42, 0.22), 0.035, 0.035), ledMat);
    led.position.set(0, sy * 0.5 + 0.03, sz * 0.5);
    group.add(led);

    return { slot, group, hitMesh, fillMat, ledMat };
  }

  private bindCanvasEvents(canvas: HTMLCanvasElement): void {
    canvas.addEventListener("pointerdown", (ev) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.lastX = ev.clientX;
      this.lastY = ev.clientY;
    });

    window.addEventListener("pointerup", () => {
      this.isDragging = false;
    });

    canvas.addEventListener("pointermove", (ev) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.isDragging) {
        const dx = ev.clientX - this.lastX;
        const dy = ev.clientY - this.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;
        this.azimuth -= dx * 0.008;
        this.polar = Math.max(0.35, Math.min(1.42, this.polar - dy * 0.008));
        this.lastX = ev.clientX;
        this.lastY = ev.clientY;
        this.updateCameraPosition();
        return;
      }

      this.updateHover(canvas);
    });

    canvas.addEventListener("click", () => {
      if (this.dragMoved || !this.hoveredInfo) return;
      if (this.hoveredInfo.kind === "part") {
        this.selectPart(this.hoveredInfo.id);
      } else if (this.hoveredInfo.kind === "slot") {
        this.tryInstallSlot(this.hoveredInfo.id);
      } else if (this.hoveredInfo.kind === "power") {
        this.triggerPowerOn();
      } else if (this.hoveredInfo.kind === "casefile") {
        sfx.playClick();
        this.showCaseFile = true;
        this.renderShell();
      }
    });

    canvas.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        this.radius = Math.max(2.9, Math.min(8.2, this.radius + ev.deltaY * 0.004));
        this.updateCameraPosition();
      },
      { passive: false }
    );
  }

  private updateHover(canvas: HTMLCanvasElement): void {
    if (!this.camera) return;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const targets: THREE.Object3D[] = [
      ...this.deskPartVisuals.map((v) => v.hitMesh),
      ...this.slotVisuals.map((v) => v.hitMesh),
      ...(this.powerButtonMesh ? [this.powerButtonMesh] : []),
      ...(this.caseFileMesh ? [this.caseFileMesh] : [])
    ];
    const hits = this.raycaster.intersectObjects(targets, false);
    const hitObj = hits[0]?.object;

    let next: { kind: "slot" | "part" | "power" | "casefile"; id: string } | null = null;
    if (hitObj?.userData?.powerBtn) {
      next = { kind: "power", id: "power" };
    } else if (hitObj?.userData?.caseFileObj) {
      next = { kind: "casefile", id: "casefile" };
    } else if (typeof hitObj?.userData?.partId === "string") {
      next = { kind: "part", id: hitObj.userData.partId };
    } else if (typeof hitObj?.userData?.slotId === "string") {
      next = { kind: "slot", id: hitObj.userData.slotId };
    }

    this.hoveredInfo = next;
    canvas.style.cursor = next ? "pointer" : "grab";

    for (const vis of this.slotVisuals) {
      const isHit = next?.kind === "slot" && next.id === vis.slot.id;
      if (vis.slot.installed_part === null) {
        vis.fillMat.opacity = isHit ? 0.62 : 0.28;
      }
    }

    if (this.hudEl) {
      if (!next) {
        this.hudEl.textContent =
          "KLIK komponen / Map Case File 3D di meja · KLIK slot di casing PCB untuk pasang · DRAG putar 360°";
      } else if (next.kind === "power") {
        this.hudEl.textContent = "⚡ TOMBOL POWER — Klik untuk menyalakan sistem & booting monitor 3D!";
      } else if (next.kind === "casefile") {
        this.hudEl.textContent = "📁 MAP CASE FILE 3D — Klik untuk membuka Dossier Briefing & Daftar Komponen!";
      } else if (next.kind === "part") {
        const p = this.deskPartVisuals.find((v) => v.part.id === next.id)?.part;
        this.hudEl.textContent = p
          ? `KLIK INSPECT & PILIH: ${p.label} (${p.analogy})`
          : "Klik untuk memilih komponen";
      } else {
        const s = this.slotVisuals.find((v) => v.slot.id === next.id)?.slot;
        this.hudEl.textContent = s
          ? s.installed_part
            ? `TERPASANG: ${s.label}`
            : this.selectedPartId
              ? `KLIK PASANG '${this.selectedPartId}' KE ${s.label}`
              : `SLOT: ${s.label} — ${s.hint}`
          : "";
      }
    }
  }

  private updateCameraPosition(): void {
    if (!this.camera) return;
    const x = this.radius * Math.sin(this.polar) * Math.sin(this.azimuth);
    const y = 0.25 + this.radius * Math.cos(this.polar);
    const z = this.radius * Math.sin(this.polar) * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(-0.1, 0.35, 0.0);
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
    this.scene = null;
    this.camera = null;
    this.slotVisuals = [];
    this.deskPartVisuals = [];
    this.animatedFans = [];
    this.rackLeds = [];
    this.caseFileMesh = null;
  }
}

function shortScenarioLabel(id: string): string {
  switch (id) {
    case "pc-desktop":
      return "1. Cold Boot PC 3D";
    case "office-network":
      return "2. Jaringan Kantor";
    case "server-rack":
      return "3. Server Rack 4U";
    case "forensics-lab":
      return "4. Forensik Disk";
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
