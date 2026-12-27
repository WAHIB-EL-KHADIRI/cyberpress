import { t } from "./i18n";
import type { CustomLabConfig, SimpleFeedback } from "./types";

const TEMPLATES: Record<string, CustomLabConfig> = {
  dmz: {
    title: "Private DMZ Office Lab",
    description: "Custom topology featuring a DMZ Web Server (port 8088) and a locked internal database.",
    flag: "FLAG{CUSTOM_DMZ_BERHASIL}",
    nodes: [
      { id: "laptop", label: "Analyst PC", role: "client", ip: "192.168.50.10", x: 85, y: 125 },
      { id: "firewall", label: "Edge Firewall", role: "firewall", ip: "192.168.50.1", x: 265, y: 125 },
      { id: "server", label: "web-dmz.local", role: "server", ip: "10.20.0.80", x: 455, y: 70 },
      { id: "db", label: "db-internal", role: "dns", ip: "10.20.0.99", x: 455, y: 185 }
    ],
    edges: [
      { from: "laptop", to: "firewall", label: "LAN" },
      { from: "firewall", to: "server", label: "DMZ" },
      { from: "firewall", to: "db", label: "VLAN-DB" }
    ],
    services: [
      {
        port: 8088,
        protocol: "TCP",
        service: "web-dmz",
        banner: "HTTP/1.1 200 OK — Welcome to Custom DMZ! FLAG{CUSTOM_DMZ_BERHASIL}",
        firewall: "ALLOW",
        risk_note: "Open DMZ web port for custom lab testing."
      },
      {
        port: 5432,
        protocol: "TCP",
        service: "postgres",
        banner: "PostgreSQL 17 Internal",
        firewall: "DENY",
        risk_note: "Internal PostgreSQL must remain blocked from external traffic!"
      }
    ]
  },
  honeypot: {
    title: "SSH Honeypot & IDS Lab",
    description: "Simulated SSH Honeypot trap (port 2222) triggering yellow IDS detection alerts.",
    flag: "FLAG{HONEYPOT_IDS_TERDETEKSI}",
    nodes: [
      { id: "laptop", label: "Scanner Lab", role: "client", ip: "10.99.0.5", x: 90, y: 125 },
      { id: "firewall", label: "IDS Sensor", role: "firewall", ip: "10.99.0.1", x: 270, y: 125 },
      { id: "server", label: "honeypot.local", role: "server", ip: "10.99.0.77", x: 455, y: 125 }
    ],
    edges: [
      { from: "laptop", to: "firewall", label: "MIRROR" },
      { from: "firewall", to: "server", label: "TRAP" }
    ],
    services: [
      {
        port: 2222,
        protocol: "TCP",
        service: "cowrie-ssh",
        banner: "SSH-2.0-Honeypot — Logged by IDS! FLAG{HONEYPOT_IDS_TERDETEKSI}",
        firewall: "LOGALLOW",
        risk_note: "Honeypot traps probes and records full alerts in IDS telemetry."
      },
      {
        port: 443,
        protocol: "TCP",
        service: "https-admin",
        banner: "TLS 1.3 Admin Panel",
        firewall: "ALLOW",
        risk_note: "Encrypted HTTPS service."
      }
    ]
  }
};

export class CustomLabBuilder {
  private container: HTMLElement;
  private draft: CustomLabConfig = structuredClone(TEMPLATES.dmz);
  private feedback = "";
  private feedbackOk = true;
  private onApply: (cfg: CustomLabConfig) => SimpleFeedback;
  private onResetDefault: () => void;

  constructor(
    container: HTMLElement,
    onApply: (cfg: CustomLabConfig) => SimpleFeedback,
    onResetDefault: () => void
  ) {
    this.container = container;
    this.onApply = onApply;
    this.onResetDefault = onResetDefault;
    this.render();
  }

  render(): void {
    const defaultFb = t(
      "Choose a template or edit the JSON configuration below, then launch it straight into the Rust WASM engine!",
      "Pilih template atau ubah konfigurasi JSON di bawah, lalu jalankan langsung di mesin Rust WASM!"
    );
    const portsHtml = this.draft.services
      .map(
        (svc, idx) => `
          <div class="builder-port-row">
            <span class="mono-strong">${svc.port}/${svc.protocol}</span>
            <span>${escapeHtml(svc.service)}</span>
            <select class="builder-select" data-port-idx="${idx}">
              <option value="ALLOW" ${svc.firewall === "ALLOW" ? "selected" : ""}>ALLOW (${t("Green", "Hijau")})</option>
              <option value="DENY" ${svc.firewall === "DENY" ? "selected" : ""}>DENY (${t("Red", "Merah")})</option>
              <option value="LOGALLOW" ${svc.firewall === "LOGALLOW" ? "selected" : ""}>LOG IDS (${t("Yellow", "Kuning")})</option>
            </select>
            <button type="button" class="btn-mini danger" data-del-port="${idx}">${t("REMOVE", "HAPUS")}</button>
          </div>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="builder-wrap">
        <div class="builder-head">
          <div>
            <h3>Custom Lab <em>Builder</em></h3>
            <p class="hw-sub">${t(
              "Build your own network topology, port firewall rules &amp; custom Flag — runs live in Rust WASM!",
              "Buat topologi jaringan, aturan port &amp; Flag sendiri — langsung jalan di Rust WASM!"
            )}</p>
          </div>
          <div class="builder-templates">
            <button type="button" class="btn-mini" data-tpl="dmz">DMZ TEMPLATE</button>
            <button type="button" class="btn-mini" data-tpl="honeypot">HONEYPOT TEMPLATE</button>
          </div>
        </div>

        <div class="hw-feedback ${this.feedbackOk ? "ok" : "err"}">${escapeHtml(this.feedback || defaultFb)}</div>

        <div class="builder-form-grid">
          <label class="builder-field">
            <span>${t("LAB TITLE", "JUDUL LAB")}</span>
            <input type="text" id="cb-title" value="${escapeAttr(this.draft.title)}" />
          </label>
          <label class="builder-field">
            <span>CUSTOM FLAG</span>
            <input type="text" id="cb-flag" value="${escapeAttr(this.draft.flag)}" />
          </label>
        </div>

        <div class="hw-section-label">${t("PORT & FIREWALL RULES", "ATURAN PORT & FIREWALL")}</div>
        <div class="builder-ports">${portsHtml}</div>
        <div class="builder-add-port">
          <input type="number" id="cb-new-port" placeholder="${t("Port (e.g. 9000)", "Port (cth 9000)")}" min="1" max="65535" />
          <input type="text" id="cb-new-svc" placeholder="${t("Service name (e.g. redis)", "Nama layanan (cth redis)")}" />
          <button type="button" class="btn-mini" id="cb-add-port-btn">+ ${t("ADD PORT", "TAMBAH PORT")}</button>
        </div>

        <div class="hw-section-label">${t("JSON CONFIGURATION (EDITABLE / SHAREABLE)", "KONFIGURASI JSON (BISA DIEDIT / DIBAGIKAN)")}</div>
        <textarea id="cb-json" class="builder-json" rows="8">${escapeHtml(JSON.stringify(this.draft, null, 2))}</textarea>

        <div class="builder-actions">
          <button type="button" class="btn-primary" id="cb-run-btn">${t("RUN IN RUST WASM", "JALANKAN DI RUST WASM")}</button>
          <button type="button" class="btn-mini" id="cb-export-btn">${t("EXPORT JSON", "EKSPOR JSON")}</button>
          <button type="button" class="btn-mini" id="cb-reset-btn">${t("RESTORE DEFAULT LAB", "KEMBALI LAB DEFAULT")}</button>
        </div>
      </div>
    `;

    this.container.querySelectorAll<HTMLButtonElement>("[data-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.tpl ?? "dmz";
        this.draft = structuredClone(TEMPLATES[key] ?? TEMPLATES.dmz);
        this.feedback = t(
          `Loaded template '${this.draft.title}'. Click "RUN IN RUST WASM" to launch it!`,
          `Template '${this.draft.title}' dimuat. Klik "JALANKAN DI RUST WASM" untuk mencobanya!`
        );
        this.feedbackOk = true;
        this.render();
      });
    });

    this.container.querySelector("#cb-title")?.addEventListener("input", (ev) => {
      this.draft.title = (ev.target as HTMLInputElement).value;
      this.syncJsonTextarea();
    });

    this.container.querySelector("#cb-flag")?.addEventListener("input", (ev) => {
      const val = (ev.target as HTMLInputElement).value;
      this.draft.flag = val;
      if (this.draft.services[0]) {
        this.draft.services[0].banner = `Custom Lab Service OK — ${val}`;
      }
      this.syncJsonTextarea();
    });

    this.container.querySelectorAll<HTMLSelectElement>(".builder-select").forEach((sel) => {
      sel.addEventListener("change", () => {
        const idx = Number(sel.dataset.portIdx);
        const val = sel.value as "ALLOW" | "DENY" | "LOGALLOW";
        if (this.draft.services[idx]) {
          this.draft.services[idx].firewall = val;
          this.syncJsonTextarea();
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("[data-del-port]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delPort);
        if (this.draft.services.length <= 1) {
          this.feedback = t(
            "A Custom Lab requires at least 1 service port.",
            "Minimal harus ada 1 port layanan dalam Custom Lab."
          );
          this.feedbackOk = false;
          this.render();
          return;
        }
        this.draft.services.splice(idx, 1);
        this.render();
      });
    });

    this.container.querySelector("#cb-add-port-btn")?.addEventListener("click", () => {
      const portInput = this.container.querySelector("#cb-new-port") as HTMLInputElement;
      const svcInput = this.container.querySelector("#cb-new-svc") as HTMLInputElement;
      const port = Number(portInput.value);
      const svc = svcInput.value.trim() || "custom-svc";
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        this.feedback = t(
          "Please enter a valid port number between 1 and 65535.",
          "Masukkan nomor port valid antara 1 sampai 65535."
        );
        this.feedbackOk = false;
        this.render();
        return;
      }
      this.draft.services.push({
        port,
        protocol: "TCP",
        service: svc,
        banner: `${svc} active on port ${port} — ${this.draft.flag}`,
        firewall: "ALLOW",
        risk_note: `Custom port ${port}/tcp (${svc})`
      });
      this.feedback = t(`Added port ${port}/tcp (${svc})!`, `Port ${port}/tcp (${svc}) ditambahkan!`);
      this.feedbackOk = true;
      this.render();
    });

    this.container.querySelector("#cb-run-btn")?.addEventListener("click", () => {
      const jsonArea = this.container.querySelector("#cb-json") as HTMLTextAreaElement;
      try {
        const parsed = JSON.parse(jsonArea.value) as CustomLabConfig;
        this.draft = parsed;
        const res = this.onApply(parsed);
        this.feedback = res.message;
        this.feedbackOk = res.ok;
      } catch (err) {
        this.feedback = `${t("Invalid JSON:", "JSON tidak valid:")} ${err instanceof Error ? err.message : String(err)}`;
        this.feedbackOk = false;
      }
      this.render();
    });

    this.container.querySelector("#cb-export-btn")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(this.draft, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "siberpress-custom-lab.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    this.container.querySelector("#cb-reset-btn")?.addEventListener("click", () => {
      this.onResetDefault();
      this.feedback = t(
        "Topology restored to default SiberPress lab (`10.10.2.50`).",
        "Topologi kembali ke jaringan lab default SiberPress (`10.10.2.50`)."
      );
      this.feedbackOk = true;
      this.render();
    });
  }

  private syncJsonTextarea(): void {
    const area = this.container.querySelector("#cb-json") as HTMLTextAreaElement | null;
    if (area) {
      area.value = JSON.stringify(this.draft, null, 2);
    }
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
