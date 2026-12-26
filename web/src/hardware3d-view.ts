import * as THREE from "three";

import type { HardwareScenario, HardwareSlot, SlotValidationResult } from "./types";

interface SlotVisual {
  slot: HardwareSlot;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  outlineMat: THREE.MeshStandardMaterial;
  ledMat: THREE.MeshStandardMaterial;
}

export class Hardware3DLab {
  private container: HTMLElement;
  private scenarios: HardwareScenario[] = [];
  private activeScenarioId = "pc-desktop";
  private selectedPartId: string | null = null;
  private lastFeedback = "Pilih komponen di bawah, lalu klik langsung kotak slot 3D untuk memasangnya (drag untuk putar 360°).";
  private lastFeedbackOk = true;
  private onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult;

  // Three.js runtime state
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private rootGroup: THREE.Group | null = null;
  private slotVisuals: SlotVisual[] = [];
  private animatedFans: THREE.Object3D[] = [];
  private powerLedMat: THREE.MeshStandardMaterial | null = null;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private rafId: number | null = null;
  private autoRotate = false;
  private isDragging = false;
  private dragMoved = false;
  private lastX = 0;
  private lastY = 0;
  private azimuth = 0.42;
  private polar = 1.18;
  private radius = 5.4;
  private hoveredSlotId: string | null = null;
  private hudEl: HTMLElement | null = null;
  private webglSupported = true;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult
  ) {
    this.container = container;
    this.onInstall = onInstall;
  }

  update(scenarios: HardwareScenario[]): void {
    this.scenarios = scenarios;
    if (!this.scenarios.some((s) => s.id === this.activeScenarioId) && this.scenarios.length > 0) {
      this.activeScenarioId = this.scenarios[0].id;
    }
    this.renderShell();
  }

  resize(): void {
    if (!this.renderer || !this.camera) return;
    const canvasWrap = this.container.querySelector(".hw3d-canvas-wrap") as HTMLElement | null;
    if (!canvasWrap) return;
    const w = Math.max(260, canvasWrap.clientWidth);
    const h = Math.max(240, canvasWrap.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private renderShell(): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;

    const installedCount = sc.slots.filter((s) => s.installed_part !== null).length;
    const completed = installedCount === sc.slots.length;

    const scenarioTabs = this.scenarios
      .map(
        (s) => `
          <button
            type="button"
            class="hw-tab ${s.id === sc.id ? "active" : ""}"
            data-sc="${s.id}"
          >${escapeHtml(shortScenarioLabel(s.id))}</button>`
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
              <span class="hw-part-cat">${escapeHtml(p.category)}</span>
            </div>
            <strong>${escapeHtml(p.label)}</strong>
            <small>${escapeHtml(p.analogy)}</small>
          </button>`;
      })
      .join("");

    const slotButtonsHtml = sc.slots
      .map((slot) => {
        const filled = slot.installed_part !== null;
        return `
          <button
            type="button"
            class="hw-slot-chip ${filled ? "filled" : ""}"
            data-slot="${slot.id}"
            ${filled ? "disabled" : ""}
          >
            <span class="slot-dot" style="background:${filled ? "#22c55e" : slot.accent_hex}"></span>
            <span>${escapeHtml(slot.label)}</span>
            <small>${filled ? "TERPASANG" : "KLIK PASANG"}</small>
          </button>`;
      })
      .join("");

    this.disposeThree();

    this.container.innerHTML = `
      <div class="hw-header">
        <div class="hw-tabs">${scenarioTabs}</div>
        <div class="hw3d-meta">
          <div>
            <h3>${escapeHtml(sc.title)}</h3>
            <p class="hw-sub">${escapeHtml(sc.subtitle)}</p>
          </div>
          <span class="hw3d-progress ${completed ? "done" : ""}">
            ${installedCount}/${sc.slots.length} SLOT ${completed ? "· MENYALA" : ""}
          </span>
        </div>
      </div>

      <div class="hw3d-stage">
        <div class="hw3d-toolbar">
          <span class="hw3d-hud-pill" id="hw3d-hud">Drag untuk putar 360° · Scroll untuk zoom · Klik slot 3D</span>
          <div class="hw3d-actions">
            <button type="button" class="btn-mini" id="hw3d-autorotate">${this.autoRotate ? "STOP PUTAR" : "AUTO PUTAR"}</button>
            <button type="button" class="btn-mini" id="hw3d-resetcam">RESET KAMERA</button>
          </div>
        </div>
        <div class="hw3d-canvas-wrap" id="hw3d-canvas-wrap"></div>
      </div>

      <div class="hw-feedback ${this.lastFeedbackOk ? "ok" : "err"}">
        ${escapeHtml(this.lastFeedback)}
      </div>

      <div class="hw-section-label">1. PILIH KOMPONEN (ATAU KLIK LANGSUNG SLOT DI MODEL 3D)</div>
      <div class="hw-parts-grid">${partsHtml}</div>

      <div class="hw-section-label">2. SLOT TARGET (BISA KLIK DI 3D ATAU TOMBOL CEPAT DI SINI)</div>
      <div class="hw-slot-chips">${slotButtonsHtml}</div>
    `;

    this.hudEl = this.container.querySelector("#hw3d-hud");

    this.container.querySelectorAll<HTMLButtonElement>(".hw-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeScenarioId = btn.dataset.sc ?? "pc-desktop";
        this.selectedPartId = null;
        this.lastFeedback = "Skenario 3D diganti! Pilih komponen lalu klik slot target di model 3D.";
        this.lastFeedbackOk = true;
        this.azimuth = 0.42;
        this.polar = 1.18;
        this.radius = 5.4;
        this.renderShell();
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>(".hw-part").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.selectedPartId = btn.dataset.part ?? null;
        this.lastFeedback = `Komponen '${this.selectedPartId}' dipilih — klik slot yang cocok di model 3D atau tombol slot di bawah.`;
        this.lastFeedbackOk = true;
        this.updatePartSelectionUi();
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>(".hw-slot-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slotId = btn.dataset.slot;
        if (slotId) this.tryInstallSlot(slotId);
      });
    });

    this.container.querySelector("#hw3d-autorotate")?.addEventListener("click", (ev) => {
      this.autoRotate = !this.autoRotate;
      (ev.currentTarget as HTMLButtonElement).textContent = this.autoRotate
        ? "STOP PUTAR"
        : "AUTO PUTAR";
    });

    this.container.querySelector("#hw3d-resetcam")?.addEventListener("click", () => {
      this.azimuth = 0.42;
      this.polar = 1.18;
      this.radius = 5.4;
      this.updateCameraPosition();
    });

    const wrap = this.container.querySelector("#hw3d-canvas-wrap") as HTMLElement | null;
    if (wrap) {
      this.mountThreeScene(wrap, sc, completed);
    }
  }

  private updatePartSelectionUi(): void {
    this.container.querySelectorAll<HTMLButtonElement>(".hw-part").forEach((b) => {
      b.classList.toggle("selected", b.dataset.part === this.selectedPartId);
    });
    const fb = this.container.querySelector(".hw-feedback");
    if (fb) {
      fb.className = `hw-feedback ${this.lastFeedbackOk ? "ok" : "err"}`;
      fb.textContent = this.lastFeedback;
    }
  }

  private tryInstallSlot(slotId: string): void {
    const sc = this.scenarios.find((s) => s.id === this.activeScenarioId);
    if (!sc) return;

    if (!this.selectedPartId) {
      const slot = sc.slots.find((s) => s.id === slotId);
      this.lastFeedback = slot
        ? `Inspeksi 3D: ${slot.label} — ${slot.hint} (Pilih komponen dulu di bawah untuk memasang!)`
        : "Pilih salah satu komponen dulu di daftar komponen di bawah.";
      this.lastFeedbackOk = true;
      this.updatePartSelectionUi();
      return;
    }

    const res = this.onInstall(sc.id, slotId, this.selectedPartId);
    this.lastFeedback = res.message;
    this.lastFeedbackOk = res.ok;
    if (res.ok) {
      this.selectedPartId = null;
    }
    this.updatePartSelectionUi();
  }

  private mountThreeScene(wrap: HTMLElement, sc: HardwareScenario, completed: boolean): void {
    try {
      const width = Math.max(280, wrap.clientWidth || 560);
      const height = Math.max(250, wrap.clientHeight || 290);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.setClearColor(0x111015, 1);
      renderer.domElement.className = "hw3d-canvas";
      wrap.innerHTML = "";
      wrap.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x111015, 8.5, 16);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.updateCameraPosition();

      // Studio lighting
      scene.add(new THREE.AmbientLight(0xf6f4ea, 0.72));
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
      keyLight.position.set(4.5, 6.2, 5.0);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
      rimLight.position.set(-4.5, 3.0, -4.0);
      scene.add(rimLight);

      // Subtle architectural blueprint grid floor
      const grid = new THREE.GridHelper(10, 20, 0x334155, 0x1e293b);
      grid.position.y = -1.42;
      scene.add(grid);

      const rootGroup = new THREE.Group();
      this.rootGroup = rootGroup;
      this.slotVisuals = [];
      this.animatedFans = [];
      this.powerLedMat = null;

      this.buildScenarioBase(rootGroup, sc.theme, completed);
      for (const slot of sc.slots) {
        const part = sc.parts.find((p) => p.id === slot.installed_part);
        const vis = this.buildSlotMesh(slot, part?.color_hex ?? null, completed);
        rootGroup.add(vis.group);
        this.slotVisuals.push(vis);
      }

      scene.add(rootGroup);
      this.bindCanvasEvents(renderer.domElement);

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(wrap);

      const animate = () => {
        this.rafId = requestAnimationFrame(animate);
        if (this.autoRotate && !this.isDragging) {
          this.azimuth += 0.0055;
          this.updateCameraPosition();
        }
        const spinSpeed = completed ? 0.18 : 0.015;
        for (const fan of this.animatedFans) {
          fan.rotation.z += spinSpeed;
        }
        if (this.powerLedMat) {
          const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.005);
          this.powerLedMat.emissiveIntensity = completed ? 1.4 * pulse : 0.25;
        }
        renderer.render(scene, camera);
      };
      animate();
      this.webglSupported = true;
    } catch {
      this.webglSupported = false;
      wrap.innerHTML = `
        <div class="hw3d-fallback">
          <strong>Mode Ringan 2D Aktif</strong>
          <p>WebGL tidak tersedia di browser ini — kamu tetap bisa memasang seluruh komponen dengan klik tombol slot di bawah!</p>
        </div>
      `;
    }
  }

  private buildScenarioBase(root: THREE.Group, theme: string, completed: boolean): void {
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x1e2028,
      roughness: 0.48,
      metalness: 0.55
    });
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x102a22,
      roughness: 0.6,
      metalness: 0.2
    });
    const ledMat = new THREE.MeshStandardMaterial({
      color: completed ? 0x22c55e : 0xff5206,
      emissive: completed ? 0x22c55e : 0xff5206,
      emissiveIntensity: completed ? 1.2 : 0.25
    });
    this.powerLedMat = ledMat;

    if (theme === "pc") {
      // Open-side PC chassis
      const backplate = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.75, 0.1), metalMat);
      backplate.position.set(0, 0, -0.58);
      root.add(backplate);

      const bottom = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 1.35), metalMat);
      bottom.position.set(0, -1.32, 0.04);
      root.add(bottom);

      const top = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.1, 1.35), metalMat);
      top.position.set(0, 1.35, 0.04);
      root.add(top);

      const mobo = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.85, 0.07), pcbMat);
      mobo.position.set(-0.1, 0.35, -0.47);
      root.add(mobo);

      // Front cooling fans
      for (const y of [0.62, -0.25]) {
        const fanRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.035, 10, 24),
          new THREE.MeshStandardMaterial({
            color: completed ? 0x22c55e : 0x334155,
            emissive: completed ? 0x16a34a : 0x000000,
            emissiveIntensity: 0.65
          })
        );
        fanRing.position.set(1.22, y, 0.05);
        fanRing.rotation.y = Math.PI / 2;
        root.add(fanRing);

        const blades = new THREE.Group();
        blades.position.set(1.2, y, 0.05);
        blades.rotation.y = Math.PI / 2;
        const bladeGeo = new THREE.BoxGeometry(0.52, 0.09, 0.02);
        const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 });
        const b1 = new THREE.Mesh(bladeGeo, bladeMat);
        const b2 = new THREE.Mesh(bladeGeo, bladeMat);
        b2.rotation.z = Math.PI / 2;
        blades.add(b1, b2);
        root.add(blades);
        this.animatedFans.push(blades);
      }

      const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), ledMat);
      pwrLed.position.set(1.22, 1.24, 0.62);
      root.add(pwrLed);
    } else if (theme === "rack") {
      // 19-inch 4U server rack frame
      const railGeo = new THREE.BoxGeometry(0.1, 2.75, 0.1);
      for (const x of [-1.05, 1.05]) {
        for (const z of [-0.58, 0.58]) {
          const rail = new THREE.Mesh(railGeo, metalMat);
          rail.position.set(x, 0.02, z);
          root.add(rail);
        }
      }
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.35), metalMat);
      base.position.set(0, -1.34, 0);
      root.add(base);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.35), metalMat);
      roof.position.set(0, 1.38, 0);
      root.add(roof);

      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.06), ledMat);
      ledBar.position.set(0, 1.38, 0.68);
      root.add(ledBar);
    } else {
      // Workbench table for Office Network & Forensics Lab
      const deskColor = theme === "forensics" ? 0x172536 : 0x201d19;
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.16, 1.65),
        new THREE.MeshStandardMaterial({ color: deskColor, roughness: 0.72, metalness: 0.15 })
      );
      desk.position.set(0, -0.15, 0);
      root.add(desk);

      // Interconnect bus cable strip along workbench
      const cableMat = new THREE.MeshStandardMaterial({
        color: completed ? 0x22c55e : 0x38bdf8,
        emissive: completed ? 0x16a34a : 0x004cff,
        emissiveIntensity: completed ? 0.9 : 0.25
      });
      const cable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.05), cableMat);
      cable.position.set(0, -0.04, -0.45);
      root.add(cable);

      const statusOrb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), ledMat);
      statusOrb.position.set(1.92, 0.04, 0.68);
      root.add(statusOrb);
    }
  }

  private buildSlotMesh(
    slot: HardwareSlot,
    installedColor: string | null,
    scenarioDone: boolean
  ): SlotVisual {
    const group = new THREE.Group();
    group.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);

    const [sx, sy, sz] = slot.size;
    const isInstalled = installedColor !== null;

    const boxGeo = new THREE.BoxGeometry(sx, sy, sz);
    const fillMat = isInstalled
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color(installedColor),
          roughness: 0.32,
          metalness: 0.45
        })
      : new THREE.MeshStandardMaterial({
          color: new THREE.Color(slot.accent_hex),
          transparent: true,
          opacity: 0.24,
          roughness: 0.5
        });

    const hitMesh = new THREE.Mesh(boxGeo, fillMat);
    hitMesh.userData.slotId = slot.id;
    group.add(hitMesh);

    const edgesGeo = new THREE.EdgesGeometry(boxGeo);
    const edgeColor = isInstalled ? (scenarioDone ? 0x22c55e : 0xf6f4ea) : new THREE.Color(slot.accent_hex);
    const lineMat = new THREE.LineBasicMaterial({ color: edgeColor });
    const wire = new THREE.LineSegments(edgesGeo, lineMat);
    group.add(wire);

    const ledMat = new THREE.MeshStandardMaterial({
      color: isInstalled ? 0x22c55e : new THREE.Color(slot.accent_hex),
      emissive: isInstalled ? 0x22c55e : new THREE.Color(slot.accent_hex),
      emissiveIntensity: isInstalled ? 1.1 : 0.35
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(Math.min(sx * 0.45, 0.32), 0.045, 0.045), ledMat);
    led.position.set(0, sy * 0.5 + 0.04, sz * 0.5);
    group.add(led);

    return { slot, group, hitMesh, outlineMat: fillMat, ledMat };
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
        if (Math.abs(dx) + Math.abs(dy) > 3) {
          this.dragMoved = true;
        }
        this.azimuth -= dx * 0.008;
        this.polar = Math.max(0.35, Math.min(2.35, this.polar - dy * 0.008));
        this.lastX = ev.clientX;
        this.lastY = ev.clientY;
        this.updateCameraPosition();
        return;
      }

      this.updateHover(canvas);
    });

    canvas.addEventListener("click", () => {
      if (this.dragMoved || !this.hoveredSlotId) return;
      this.tryInstallSlot(this.hoveredSlotId);
    });

    canvas.addEventListener(
      "wheel",
      (ev) => {
        ev.preventDefault();
        this.radius = Math.max(2.9, Math.min(8.5, this.radius + ev.deltaY * 0.004));
        this.updateCameraPosition();
      },
      { passive: false }
    );
  }

  private updateHover(canvas: HTMLCanvasElement): void {
    if (!this.camera) return;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = this.slotVisuals.map((v) => v.hitMesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    const hitSlotId = (hits[0]?.object?.userData?.slotId as string | undefined) ?? null;

    if (hitSlotId !== this.hoveredSlotId) {
      this.hoveredSlotId = hitSlotId;
      for (const vis of this.slotVisuals) {
        const isHit = vis.slot.id === hitSlotId;
        if (vis.slot.installed_part === null) {
          vis.outlineMat.opacity = isHit ? 0.58 : 0.24;
        }
        vis.ledMat.emissiveIntensity = isHit ? 1.6 : vis.slot.installed_part ? 1.1 : 0.35;
      }
      canvas.style.cursor = hitSlotId ? "pointer" : "grab";
      if (this.hudEl) {
        if (hitSlotId) {
          const match = this.slotVisuals.find((v) => v.slot.id === hitSlotId)?.slot;
          this.hudEl.textContent = match
            ? match.installed_part
              ? `TERPASANG: ${match.label}`
              : this.selectedPartId
                ? `KLIK UNTUK PASANG '${this.selectedPartId}' KE ${match.label}`
                : `SLOT: ${match.label} — ${match.hint}`
            : "";
        } else {
          this.hudEl.textContent =
            "Drag untuk putar 360° · Scroll untuk zoom · Klik slot 3D";
        }
      }
    }
  }

  private updateCameraPosition(): void {
    if (!this.camera) return;
    const x = this.radius * Math.sin(this.polar) * Math.sin(this.azimuth);
    const y = this.radius * Math.cos(this.polar);
    const z = this.radius * Math.sin(this.polar) * Math.cos(this.azimuth);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, 0, 0);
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
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
    this.rootGroup = null;
    this.slotVisuals = [];
    this.animatedFans = [];
  }

  isWebGlActive(): boolean {
    return this.webglSupported;
  }
}

function shortScenarioLabel(id: string): string {
  switch (id) {
    case "pc-desktop":
      return "1. PC Desktop 3D";
    case "office-network":
      return "2. Jaringan Kantor 3D";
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
