import type { HardwareScenario, SlotValidationResult } from "./types";

export class HardwareLabView {
  private container: HTMLElement;
  private selectedScenarioId = "pc-desktop";
  private selectedPartId: string | null = null;
  private lastMessage = "Pilih komponen di bawah, lalu klik slot yang tepat pada papan mesin.";
  private lastOk: boolean | null = null;
  private onInstall: (
    scenarioId: string,
    slotId: string,
    partId: string
  ) => SlotValidationResult;

  constructor(
    container: HTMLElement,
    onInstall: (scenarioId: string, slotId: string, partId: string) => SlotValidationResult
  ) {
    this.container = container;
    this.onInstall = onInstall;
  }

  render(scenarios: HardwareScenario[]): void {
    const active =
      scenarios.find((s) => s.id === this.selectedScenarioId) ?? scenarios[0];
    if (!active) return;

    this.container.innerHTML = "";

    const switcher = document.createElement("div");
    switcher.className = "hw-switcher";
    for (const sc of scenarios) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hw-tab-btn ${sc.id === active.id ? "active" : ""}`;
      btn.textContent = sc.title;
      btn.addEventListener("click", () => {
        this.selectedScenarioId = sc.id;
        this.selectedPartId = null;
        this.lastMessage = "Pilih komponen lalu klik slot target.";
        this.lastOk = null;
        this.render(scenarios);
      });
      switcher.appendChild(btn);
    }
    this.container.appendChild(switcher);

    const sub = document.createElement("p");
    sub.className = "hw-subtitle";
    sub.textContent = active.subtitle;
    this.container.appendChild(sub);

    // Isometric board slots
    const board = document.createElement("div");
    board.className = "hw-board";
    for (const slot of active.slots) {
      const card = document.createElement("button");
      card.type = "button";
      const installed = slot.installed_part !== null;
      card.className = `hw-slot ${installed ? "installed" : ""} ${
        this.selectedPartId && !installed ? "ready-target" : ""
      }`;
      card.innerHTML = `
        <span class="hw-slot-badge">${installed ? "TERPASANG" : "SLOT KOSONG"}</span>
        <strong>${slot.label}</strong>
        <span class="hw-slot-hint">${
          installed ? `Komponen: ${slot.installed_part?.toUpperCase()}` : slot.hint
        }</span>
      `;
      card.addEventListener("click", () => {
        if (!this.selectedPartId) {
          this.lastMessage = "Pilih dulu salah satu komponen dari daftar di bawah!";
          this.lastOk = false;
          this.render(scenarios);
          return;
        }
        const res = this.onInstall(active.id, slot.id, this.selectedPartId);
        this.lastMessage = res.message;
        this.lastOk = res.ok;
        if (res.ok) {
          this.selectedPartId = null;
        }
      });
      board.appendChild(card);
    }
    this.container.appendChild(board);

    // Parts tray
    const trayTitle = document.createElement("div");
    trayTitle.className = "hw-tray-label";
    trayTitle.textContent = "KOMPONEN TERSEDIA (KLIK UNTUK MEMILIH):";
    this.container.appendChild(trayTitle);

    const tray = document.createElement("div");
    tray.className = "hw-parts-grid";
    for (const part of active.parts) {
      const alreadyUsed = active.slots.some((s) => s.installed_part === part.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.disabled = alreadyUsed;
      btn.className = `hw-part-card ${this.selectedPartId === part.id ? "selected" : ""} ${
        alreadyUsed ? "used" : ""
      }`;
      btn.innerHTML = `
        <span class="hw-cat">${part.category}</span>
        <strong>${part.label}</strong>
        <small>${part.analogy}</small>
      `;
      btn.addEventListener("click", () => {
        this.selectedPartId = part.id;
        this.lastMessage = `Dipilih: ${part.label} — sekarang klik slot tujuan di atas!`;
        this.lastOk = null;
        this.render(scenarios);
      });
      tray.appendChild(btn);
    }
    this.container.appendChild(tray);

    const feedback = document.createElement("div");
    feedback.className = `hw-feedback ${
      this.lastOk === true ? "ok" : this.lastOk === false ? "err" : ""
    }`;
    feedback.textContent = this.lastMessage;
    this.container.appendChild(feedback);
  }
}
