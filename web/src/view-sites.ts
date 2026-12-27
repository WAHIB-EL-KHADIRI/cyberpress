import { getLang, preserveFocusAfter, t } from "./i18n";
import { sfx } from "./sfx";
import type {
  CryptoTransformResult,
  DnsQueryResult,
  ForensicsInspectResult,
  HttpSimResult,
  LanSimResult,
  MiniCodeResult,
  SimpleFeedback,
  UiStateSnapshot
} from "./types";
import type { LabBridge } from "./wasm-bridge";

export type ViewSiteKind =
  | "site-dns"
  | "site-http"
  | "site-lan"
  | "site-forensics"
  | "site-phishing"
  | "site-crypto";

export interface ViewSitesUiState {
  dnsType: string;
  dnsSub: string;
  dnsResult: DnsQueryResult | null;
  httpMethod: string;
  httpPath: string;
  httpHeaderKey: string;
  httpHeaderVal: string;
  httpCookie: string;
  httpResult: HttpSimResult | null;
  lanMode: "star" | "bus" | "ring" | "wifi" | "ping";
  lanBroken: boolean;
  lanTarget: string;
  lanResult: LanSimResult | null;
  forenFile: string;
  forenResult: ForensicsInspectResult | null;
  phishCaseId: string;
  phishActiveCallout: number;
  phishInspected: Record<number, boolean>;
  phishMsg: string | null;
  cryptoTab: "crypto" | "code";
  cryptoMode: string;
  cryptoText: string;
  cryptoShift: number;
  cryptoResult: CryptoTransformResult | null;
  codeLang: "python" | "rust";
  codeSource: string;
  codeResult: MiniCodeResult | null;
}

export function createInitialViewSitesState(): ViewSitesUiState {
  return {
    dnsType: "CNAME",
    dnsSub: "shop",
    dnsResult: null,
    httpMethod: "GET",
    httpPath: "/admin",
    httpHeaderKey: "",
    httpHeaderVal: "",
    httpCookie: "",
    httpResult: null,
    lanMode: "star",
    lanBroken: false,
    lanTarget: "8.8.8.8",
    lanResult: null,
    forenFile: "ransom-letter.pdf",
    forenResult: null,
    phishCaseId: "phish-1",
    phishActiveCallout: 1,
    phishInspected: { 1: true },
    phishMsg: null,
    cryptoTab: "crypto",
    cryptoMode: "caesar_dec",
    cryptoText: "FBEHUSUHVV",
    cryptoShift: 3,
    cryptoResult: null,
    codeLang: "python",
    codeSource:
      '# Mini Cybersecurity Python Script\ntarget = "cyberpress.lab"\nprint("Scanning authorized target: " + target)\nprint("Connection status: SAFE")',
    codeResult: null
  };
}

export function getViewSiteMeta(kind: ViewSiteKind): { icon: string; label: string } {
  switch (kind) {
    case "site-dns":
      return { icon: "🌐", label: t("How DNS Works", "Cara Kerja DNS") };
    case "site-http":
      return { icon: "🌍", label: t("How HTTP Works", "Cara Kerja HTTP") };
    case "site-lan":
      return { icon: "📡", label: t("LAN Topologies & Ping", "Topologi LAN & Ping") };
    case "site-forensics":
      return { icon: "🧪", label: t("Forensics EXIF/GPS", "Forensik EXIF/GPS") };
    case "site-phishing":
      return { icon: "🔍", label: t("Phishing Inspector", "Inspektor Phishing") };
    case "site-crypto":
      return { icon: "🔐", label: t("Crypto & Code Runner", "Kripto & Code Runner") };
  }
}

export function renderInteractiveViewSite(
  container: HTMLElement,
  kind: ViewSiteKind,
  state: UiStateSnapshot,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onSubmitFlag: (flag: string) => SimpleFeedback,
  onUiChange: () => void
): void {
  preserveFocusAfter(container, () => {
    if (kind === "site-dns") {
      renderDnsSite(container, ui, bridge, onFlagEvent, onUiChange);
    } else if (kind === "site-http") {
      renderHttpSite(container, ui, bridge, onFlagEvent, onUiChange);
    } else if (kind === "site-lan") {
      renderLanSite(container, ui, bridge, onFlagEvent, onUiChange);
    } else if (kind === "site-forensics") {
      renderForensicsSite(container, ui, bridge, onFlagEvent, onUiChange);
    } else if (kind === "site-phishing") {
      renderPhishingSite(container, state, ui, onSubmitFlag, onUiChange);
    } else {
      renderCryptoCodeSite(container, ui, bridge, onFlagEvent, onUiChange);
    }
  });
}

function renderDnsSite(
  container: HTMLElement,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onUiChange: () => void
): void {
  const res = ui.dnsResult;
  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · HOW DNS WORKS (RUST WASM)</span>
          <h3>🌐 ${t("How DNS Works &amp; <em>CLI-Bridge Mirror</em>", "Cara Kerja DNS &amp; <em>CLI-Bridge Mirror</em>")}</h3>
        </div>
        <div class="ma-chips">
          <button type="button" class="ma-chip" data-dns-preset="CNAME|shop">CNAME shop</button>
          <button type="button" class="ma-chip" data-dns-preset="MX|@">MX @</button>
          <button type="button" class="ma-chip" data-dns-preset="A|www">A www</button>
          <button type="button" class="ma-chip" data-dns-preset="TXT|@">TXT @ (Flag!)</button>
        </div>
      </div>

      <form class="vs-query-bar" id="vs-dns-form">
        <select id="vs-dns-type">
          ${["A", "AAAA", "CNAME", "MX", "TXT"]
            .map((tp) => `<option value="${tp}" ${ui.dnsType === tp ? "selected" : ""}>${tp}</option>`)
            .join("")}
        </select>
        <input type="text" id="vs-dns-sub" value="${escapeAttr(ui.dnsSub)}" placeholder="${t("subdomain (e.g. shop, www, @)", "subdomain (cth: shop, www, @)")}" />
        <span class="vs-domain-pill">.cyberpress.lab</span>
        <button type="submit" class="ma-claim-btn">${t("Send DNS Query ▶", "Kirim Permintaan DNS ▶")}</button>
      </form>

      ${
        res
          ? `
            <div class="vs-cli-mirror">
              <div class="vs-cli-head">💻 ${t("REAL TERMINAL COMMAND PREVIEW (CLI MIRROR)", "PREVIEW PERINTAH TERMINAL ASLI (CLI MIRROR)")}</div>
              <div><code>$ ${escapeHtml(res.cli_nslookup)}</code></div>
              <div><code>$ ${escapeHtml(res.cli_dig)}</code></div>
            </div>

            <div class="vs-hops-row">
              ${res.hops
                .map(
                  (h) => `
                  <div class="vs-hop-card">
                    <span class="vs-hop-num">${h.step}</span>
                    <strong>${escapeHtml(h.node)}</strong>
                    <small>${escapeHtml(h.detail)}</small>
                  </div>`
                )
                .join("")}
            </div>

            <div class="ma-card">
              <div class="ma-card-top">
                <strong>${t("DNS RECORD RESULT", "HASIL RECORD DNS")} (${escapeHtml(res.fqdn)})</strong>
                <span class="ma-verdict clean">${escapeHtml(res.record_type)}</span>
              </div>
              <div class="ma-banner">${res.answers.map((a) => `<div><code>${escapeHtml(a)}</code></div>`).join("")}</div>
              <div class="ma-note">${escapeHtml(res.explanation)}</div>
              ${res.unlocked_flag ? `<div class="agent-flag-pill">🏆 ${t("Flag Auto-Unlocked:", "Flag Terbuka Otomatis:")} <code>${escapeHtml(res.unlocked_flag)}</code></div>` : ""}
            </div>`
          : `<div class="ma-empty">${t(
              "Choose a record type (A / AAAA / CNAME / MX / TXT) and enter a subdomain, then click <strong>Send DNS Query</strong> to watch DNS hops &amp; real terminal commands!",
              "Pilih tipe record (A / AAAA / CNAME / MX / TXT) dan isi subdomain, lalu klik <strong>Kirim Permintaan DNS</strong> untuk melihat alur hop DNS &amp; perintah terminal aslinya!"
            )}</div>`
      }
    </div>
  `;

  const run = () => {
    const r = bridge.runDnsSite(ui.dnsType, ui.dnsSub, "cyberpress.lab");
    ui.dnsResult = r;
    if (r.unlocked_flag) sfx.playPowerBoot();
    else sfx.playSnap();
    onFlagEvent(r.unlocked_flag);
    onUiChange();
  };

  container.querySelectorAll<HTMLButtonElement>("[data-dns-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [tp, s] = (btn.dataset.dnsPreset ?? "A|www").split("|");
      ui.dnsType = tp ?? "A";
      ui.dnsSub = s ?? "";
      run();
    });
  });

  container.querySelector("#vs-dns-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    ui.dnsType = (container.querySelector("#vs-dns-type") as HTMLSelectElement).value;
    ui.dnsSub = (container.querySelector("#vs-dns-sub") as HTMLInputElement).value;
    run();
  });
}

function renderHttpSite(
  container: HTMLElement,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onUiChange: () => void
): void {
  const res = ui.httpResult;
  const statusClass = !res ? "" : res.status_code < 300 ? "clean" : res.status_code < 400 ? "warn" : "bad";

  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · HOW HTTP WORKS &amp; HEADERS</span>
          <h3>🌍 Mini-Browser &amp; <em>HTTP Request Builder</em></h3>
        </div>
        <div class="ma-chips">
          <button type="button" class="ma-chip" data-http-preset="GET|/|">GET /</button>
          <button type="button" class="ma-chip" data-http-preset="POST|/login|">POST /login (Set-Cookie)</button>
          <button type="button" class="ma-chip" data-http-preset="GET|/admin|">GET /admin (403)</button>
          <button type="button" class="ma-chip" data-http-preset="GET|/admin|role=admin">GET /admin + Cookie</button>
          <button type="button" class="ma-chip" data-http-preset="POST|/api/users|">POST /api/users</button>
        </div>
      </div>

      <form class="vs-http-form" id="vs-http-form">
        <div class="vs-query-bar">
          <select id="vs-http-method">
            ${["GET", "POST", "PUT", "DELETE"]
              .map((m) => `<option value="${m}" ${ui.httpMethod === m ? "selected" : ""}>${m}</option>`)
              .join("")}
          </select>
          <span class="vs-domain-pill">https://cyberpress.lab</span>
          <input type="text" id="vs-http-path" value="${escapeAttr(ui.httpPath)}" placeholder="/admin" />
          <button type="submit" class="ma-claim-btn">${t("Send Request ▶", "Kirim Request ▶")}</button>
        </div>
        <div class="vs-http-extras">
          <input type="text" id="vs-http-cookie" value="${escapeAttr(ui.httpCookie)}" placeholder="${t("Cookie header (e.g. role=admin)", "Cookie header (cth: role=admin)")}" />
          <input type="text" id="vs-http-hkey" value="${escapeAttr(ui.httpHeaderKey)}" placeholder="${t("Custom Header Key (optional)", "Custom Header Key (opsional)")}" />
          <input type="text" id="vs-http-hval" value="${escapeAttr(ui.httpHeaderVal)}" placeholder="${t("Custom Header Value", "Custom Header Value")}" />
        </div>
      </form>

      ${
        res
          ? `
            <div class="vs-cli-mirror">
              <div class="vs-cli-head">💻 ${t("REAL CURL COMMAND PREVIEW", "PREVIEW PERINTAH CURL ASLI")}</div>
              <div><code>$ ${escapeHtml(res.cli_curl)}</code></div>
            </div>

            <div class="vs-raw-grid">
              <div class="ma-card">
                <div class="ma-card-top"><strong>RAW HTTP REQUEST</strong><span class="ma-pill">CLIENT -> SERVER</span></div>
                <pre class="trace-json">${escapeHtml(res.raw_request)}</pre>
              </div>
              <div class="ma-card">
                <div class="ma-card-top">
                  <strong>RAW HTTP RESPONSE</strong>
                  <span class="ma-verdict ${statusClass}">${res.status_code} ${escapeHtml(res.status_text)}</span>
                </div>
                <pre class="trace-json">${escapeHtml(res.raw_response)}</pre>
              </div>
            </div>

            <div class="ma-card">
              <div class="ma-card-top"><strong>🛡 ${t("ACTIVE SECURITY HEADERS", "SECURITY HEADERS AKTIF")}</strong></div>
              <div class="tag-mini-row">${res.security_headers.map((h) => `<span>${escapeHtml(h.split(":")[0])}</span>`).join("")}</div>
              <div class="ma-note">${escapeHtml(res.body_preview)}</div>
              ${res.unlocked_flag ? `<div class="agent-flag-pill">🏆 ${t("Flag Auto-Unlocked:", "Flag Terbuka Otomatis:")} <code>${escapeHtml(res.unlocked_flag)}</code></div>` : ""}
            </div>`
          : `<div class="ma-empty">${t(
              "Pick a preset above or send a request like <code>GET /admin</code> with <code>Cookie: role=admin</code> to inspect Raw HTTP, Status Codes &amp; <code>curl</code>!",
              "Pilih preset di kanan atas atau ketik endpoint seperti <code>/admin</code> dan <code>Cookie: role=admin</code> untuk melihat Raw HTTP Request, Status Code, &amp; perintah <code>curl</code>!"
            )}</div>`
      }
    </div>
  `;

  const run = () => {
    const r = bridge.runHttpSite(
      ui.httpMethod,
      ui.httpPath,
      ui.httpHeaderKey,
      ui.httpHeaderVal,
      ui.httpCookie
    );
    ui.httpResult = r;
    if (r.unlocked_flag) sfx.playPowerBoot();
    else if (r.status_code >= 400) sfx.playError();
    else sfx.playSnap();
    onFlagEvent(r.unlocked_flag);
    onUiChange();
  };

  container.querySelectorAll<HTMLButtonElement>("[data-http-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [m, p, c] = (btn.dataset.httpPreset ?? "GET|/|").split("|");
      ui.httpMethod = m ?? "GET";
      ui.httpPath = p ?? "/";
      ui.httpCookie = c ?? "";
      run();
    });
  });

  container.querySelector("#vs-http-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    ui.httpMethod = (container.querySelector("#vs-http-method") as HTMLSelectElement).value;
    ui.httpPath = (container.querySelector("#vs-http-path") as HTMLInputElement).value;
    ui.httpCookie = (container.querySelector("#vs-http-cookie") as HTMLInputElement).value;
    ui.httpHeaderKey = (container.querySelector("#vs-http-hkey") as HTMLInputElement).value;
    ui.httpHeaderVal = (container.querySelector("#vs-http-hval") as HTMLInputElement).value;
    run();
  });
}

function renderLanSite(
  container: HTMLElement,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onUiChange: () => void
): void {
  const res = ui.lanResult ?? bridge.runLanSite(ui.lanMode, ui.lanBroken, ui.lanTarget);
  const svgDiagram = renderLanTopologySvg(ui.lanMode, ui.lanBroken);
  const isBadBadge =
    res.status_badge.includes("MATI") ||
    res.status_badge.includes("TERPUTUS") ||
    res.status_badge.includes("TERBLOKIR") ||
    res.status_badge.includes("DOWN") ||
    res.status_badge.includes("BROKEN") ||
    res.status_badge.includes("BLOCKED");

  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · LAN TOPOLOGIES, HOTEL WI-FI &amp; PING</span>
          <h3>📡 ${t("LAN Topologies, MAC Spoofing &amp; <em>Network Ping</em>", "Topologi LAN, MAC Spoofing &amp; <em>Network Ping</em>")}</h3>
        </div>
        <div class="ma-subtabs">
          <button type="button" class="ma-tab ${ui.lanMode === "star" ? "active" : ""}" data-lan="star">⭐ Star</button>
          <button type="button" class="ma-tab ${ui.lanMode === "bus" ? "active" : ""}" data-lan="bus">➖ Bus</button>
          <button type="button" class="ma-tab ${ui.lanMode === "ring" ? "active" : ""}" data-lan="ring">⭕ Ring</button>
          <button type="button" class="ma-tab ${ui.lanMode === "wifi" ? "active" : ""}" data-lan="wifi">📶 Hotel Wi-Fi</button>
          <button type="button" class="ma-tab ${ui.lanMode === "ping" ? "active" : ""}" data-lan="ping">📶 Network Ping</button>
        </div>
      </div>

      ${
        ui.lanMode === "star" || ui.lanMode === "bus" || ui.lanMode === "ring"
          ? `<div class="vs-lan-visual">
               ${svgDiagram}
               <div class="vs-lan-ctrls">
                 <button type="button" class="ma-chip danger-chip ${ui.lanBroken ? "active" : ""}" id="btn-lan-break">
                   ${ui.lanBroken ? t("🔧 RECONNECT CABLE", "🔧 SAMBUNG KEMBALI KABEL") : t("✂ CUT 1 CABLE (TEST FAULT TOLERANCE!)", "✂ PUTUS 1 KABEL (UJI KETAHANAN!)")}
                 </button>
               </div>
             </div>`
          : `<form class="vs-query-bar" id="vs-lan-form">
               <input type="text" id="vs-lan-target" value="${escapeAttr(ui.lanTarget)}" placeholder="${ui.lanMode === "wifi" ? "MAC Address (VIP: AA:BB:CC:11:22:33)" : t("Target IP (e.g. 8.8.8.8)", "Target IP (cth: 8.8.8.8)")}" />
               <button type="submit" class="ma-claim-btn">${ui.lanMode === "wifi" ? t("Connect Wi-Fi ▶", "Sambungkan Wi-Fi ▶") : "Send Ping Request ▶"}</button>
             </form>`
      }

      <div class="vs-cli-mirror">
        <div class="vs-cli-head">💻 CLI MIRROR</div>
        <div><code>$ ${escapeHtml(res.cli_preview)}</code></div>
      </div>

      <div class="ma-card">
        <div class="ma-card-top">
          <strong>${escapeHtml(res.title)}</strong>
          <span class="ma-verdict ${isBadBadge ? "bad" : "clean"}">${escapeHtml(res.status_badge)}</span>
        </div>
        <div class="ma-banner">${res.packets_log.map((l) => `<div><code>${escapeHtml(l)}</code></div>`).join("")}</div>
        <div class="ma-note">${escapeHtml(res.explanation)}</div>
        ${res.unlocked_flag ? `<div class="agent-flag-pill">🏆 ${t("Flag Auto-Unlocked:", "Flag Terbuka Otomatis:")} <code>${escapeHtml(res.unlocked_flag)}</code></div>` : ""}
      </div>
    </div>
  `;

  const run = () => {
    const r = bridge.runLanSite(ui.lanMode, ui.lanBroken, ui.lanTarget);
    ui.lanResult = r;
    if (r.unlocked_flag) sfx.playPowerBoot();
    else sfx.playClick();
    onFlagEvent(r.unlocked_flag);
    onUiChange();
  };

  container.querySelectorAll<HTMLButtonElement>("[data-lan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.lanMode = (btn.dataset.lan as ViewSitesUiState["lanMode"]) ?? "star";
      if (ui.lanMode === "wifi" && ui.lanTarget === "8.8.8.8") ui.lanTarget = "AA:BB:CC:11:22:33";
      if (ui.lanMode === "ping" && ui.lanTarget.includes(":")) ui.lanTarget = "8.8.8.8";
      run();
    });
  });

  container.querySelector("#btn-lan-break")?.addEventListener("click", () => {
    ui.lanBroken = !ui.lanBroken;
    run();
  });

  container.querySelector("#vs-lan-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    ui.lanTarget = (container.querySelector("#vs-lan-target") as HTMLInputElement).value;
    run();
  });
}

function renderLanTopologySvg(mode: string, broken: boolean): string {
  const okCol = "#22c55e";
  const deadCol = "#ef4444";
  if (mode === "bus") {
    const c = broken ? deadCol : okCol;
    return `<svg viewBox="0 0 460 130" class="vs-lan-svg">
      <line x1="30" y1="65" x2="210" y2="65" stroke="${c}" stroke-width="4" />
      <line x1="${broken ? "245" : "210"}" y1="65" x2="430" y2="65" stroke="${c}" stroke-width="4" stroke-dasharray="${broken ? "6 4" : ""}" />
      ${broken ? `<text x="227" y="70" fill="#ef4444" font-size="18" text-anchor="middle">✂</text>` : ""}
      ${[70, 170, 290, 390]
        .map(
          (x, i) => `
          <line x1="${x}" y1="65" x2="${x}" y2="34" stroke="${c}" stroke-width="2" />
          <rect x="${x - 24}" y="12" width="48" height="24" rx="5" fill="#17151c" stroke="${c}" stroke-width="2" />
          <text x="${x}" y="28" fill="#f4f2e6" font-size="10" font-family="monospace" text-anchor="middle">PC-${i + 1}</text>`
        )
        .join("")}
      <text x="230" y="110" fill="#94a3b8" font-size="10.5" font-family="monospace" text-anchor="middle">${t(
        broken ? "BUS TOPOLOGY — BACKBONE CUT: ALL PCs OFFLINE!" : "BUS TOPOLOGY — SINGLE SHARED BACKBONE CABLE",
        broken ? "TOPOLOGI BUS — BACKBONE PUTUS: SEMUA PC MATI!" : "TOPOLOGI BUS — 1 KABEL TULANG PUNGGUNG BERSAMA"
      )}</text>
    </svg>`;
  }
  if (mode === "ring") {
    const c = broken ? deadCol : okCol;
    return `<svg viewBox="0 0 460 130" class="vs-lan-svg">
      <ellipse cx="230" cy="60" rx="140" ry="38" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="${broken ? "10 6" : ""}" />
      ${broken ? `<text x="230" y="26" fill="#ef4444" font-size="16" text-anchor="middle">✂ ${t("CUT", "PUTUS")}</text>` : ""}
      ${[
        [90, 60, "PC-1"],
        [230, 98, "PC-2"],
        [370, 60, "PC-3"],
        [230, 22, "PC-4"]
      ]
        .map(
          ([x, y, lbl]) => `
          <rect x="${Number(x) - 24}" y="${Number(y) - 12}" width="48" height="24" rx="5" fill="#17151c" stroke="${c}" stroke-width="2" />
          <text x="${x}" y="${Number(y) + 4}" fill="#f4f2e6" font-size="10" font-family="monospace" text-anchor="middle">${lbl}</text>`
        )
        .join("")}
    </svg>`;
  }
  return `<svg viewBox="0 0 460 130" class="vs-lan-svg">
    ${[
      [75, 28, "PC-1", false],
      [75, 102, "PC-2", broken],
      [385, 28, "PC-3", false],
      [385, 102, "PC-4", false]
    ]
      .map(([x, y, lbl, isDead]) => {
        const col = isDead ? deadCol : okCol;
        return `
          <line x1="230" y1="65" x2="${x}" y2="${y}" stroke="${col}" stroke-width="2.5" stroke-dasharray="${isDead ? "5 4" : ""}" />
          <rect x="${Number(x) - 24}" y="${Number(y) - 12}" width="48" height="24" rx="5" fill="#17151c" stroke="${col}" stroke-width="2" />
          <text x="${x}" y="${Number(y) + 4}" fill="#f4f2e6" font-size="10" font-family="monospace" text-anchor="middle">${lbl}</text>`;
      })
      .join("")}
    <rect x="184" y="47" width="92" height="36" rx="6" fill="#004cff" stroke="#93c5fd" stroke-width="2" />
    <text x="230" y="69" fill="#ffffff" font-size="11" font-family="monospace" font-weight="bold" text-anchor="middle">SWITCH L2</text>
  </svg>`;
}

function renderForensicsSite(
  container: HTMLElement,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onUiChange: () => void
): void {
  const res = ui.forenResult ?? bridge.runForensicsSite(ui.forenFile);
  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · DIGITAL FORENSICS (PDFINFO &amp; EXIFTOOL)</span>
          <h3>🧪 ${t("Metadata Forensics &amp; <em>EXIF GPS Tracker</em>", "Lab Forensik Metadata &amp; <em>Pelacak GPS EXIF</em>")}</h3>
        </div>
      </div>

      <div class="ma-note"><strong>${t("Case:", "Kasus:")}</strong> ${t(
        "The lab's mascot cat has been catnapped! Click each exhibit file below to run <code>pdfinfo</code>, <code>exiftool</code> &amp; SHA-256 verification with intact Chain of Custody!",
        "Kucing maskot lab diculik! Klik berkas barang bukti di bawah untuk menjalankan <code>pdfinfo</code>, <code>exiftool</code>, &amp; verifikasi hash SHA-256 tanpa merusak Chain of Custody!"
      )}</div>

      <div class="ma-sample-tabs">
        ${["ransom-letter.pdf", "bukti-foto.jpg", "catatan-rahasia.zip"]
          .map(
            (f) => `<button type="button" class="ma-chip ${ui.forenFile === f ? "active" : ""}" data-ffile="${f}">📄 ${f}</button>`
          )
          .join("")}
      </div>

      <div class="vs-cli-mirror">
        <div class="vs-cli-head">💻 ${t("FORENSICS TERMINAL (READ-ONLY)", "TERMINAL FORENSIK (macOS/LINUX STYLE)")}</div>
        <div><code>$ ${escapeHtml(res.cli_cmd)}</code></div>
        <pre class="trace-json" style="margin-top:6px;">${escapeHtml(res.terminal_output)}</pre>
      </div>

      <div class="ma-card">
        <div class="ma-card-top"><strong>${t("METADATA &amp; HASH TABLE", "TABEL METADATA &amp; HASH")}</strong><span class="ma-pill">READ-ONLY VERIFIED</span></div>
        <div class="vs-meta-grid">
          ${res.metadata_pairs
            .map(([k, v]) => `<div><span>${escapeHtml(k)}</span><code>${escapeHtml(v)}</code></div>`)
            .join("")}
        </div>
        ${
          res.gps_coords
            ? `<div class="vs-gps-box">
                 <strong>📍 ${t("GPS COORDINATES DETECTED:", "PIN KOORDINAT GPS TERDETEKSI:")} ${escapeHtml(res.gps_coords)}</strong>
                 <div>${escapeHtml(res.gps_location ?? "")}</div>
               </div>`
            : ""
        }
        ${res.unlocked_flag ? `<div class="agent-flag-pill">🏆 ${t("Flag Auto-Unlocked:", "Flag Terbuka Otomatis:")} <code>${escapeHtml(res.unlocked_flag)}</code></div>` : ""}
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>("[data-ffile]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.forenFile = btn.dataset.ffile ?? "ransom-letter.pdf";
      const r = bridge.runForensicsSite(ui.forenFile);
      ui.forenResult = r;
      if (r.unlocked_flag) sfx.playPowerBoot();
      else sfx.playSnap();
      onFlagEvent(r.unlocked_flag);
      onUiChange();
    });
  });
}

function renderPhishingSite(
  container: HTMLElement,
  state: UiStateSnapshot,
  ui: ViewSitesUiState,
  onSubmitFlag: (flag: string) => SimpleFeedback,
  onUiChange: () => void
): void {
  const cases = state.interactive_sites.phishing_cases;
  const active = cases.find((c) => c.id === ui.phishCaseId) ?? cases[0];
  const curCallout = active.callouts.find((c) => c.num === ui.phishActiveCallout) ?? active.callouts[0];
  const allSeen = Object.keys(ui.phishInspected).length >= 3;

  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · PHISHING EMAILS IN ACTION</span>
          <h3>🔍 ${t("Phishing Inspector with Callouts <em>(1) (2) (3)</em>", "Inspektor Phishing Ber-Callout <em>(1) (2) (3)</em>")}</h3>
        </div>
        <div class="ma-chips">
          ${cases
            .map(
              (c, i) => `<button type="button" class="ma-chip ${c.id === active.id ? "active" : ""}" data-pcase="${c.id}">${t("Case", "Kasus")} ${i + 1}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="vs-email-box">
        <div class="vs-email-row">
          <span class="vs-email-lbl">From:</span>
          <code>${escapeHtml(active.from_display)}</code>
          <button type="button" class="vs-callout-dot ${ui.phishActiveCallout === 1 ? "active" : ""}" data-pdot="1">1</button>
        </div>
        <div class="vs-email-row">
          <span class="vs-email-lbl">Reply-To:</span>
          <code>${escapeHtml(active.reply_to)}</code>
        </div>
        <div class="vs-email-row">
          <span class="vs-email-lbl">Subject:</span>
          <strong>${escapeHtml(active.subject)}</strong>
          <button type="button" class="vs-callout-dot ${ui.phishActiveCallout === 2 ? "active" : ""}" data-pdot="2">2</button>
        </div>
        <div class="vs-email-body">
          ${active.body_lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}
        </div>
        <div class="vs-email-attach">
          <span>📎 ${t("Attachment:", "Lampiran:")} <code>${escapeHtml(active.attachment)}</code></span>
          <button type="button" class="vs-callout-dot ${ui.phishActiveCallout === 3 ? "active" : ""}" data-pdot="3">3</button>
        </div>
      </div>

      <div class="ma-card vs-callout-detail">
        <div class="ma-card-top">
          <strong>🟡 ${t("CALLOUT FINDING", "TEMUAN CALLOUT")} (${curCallout.num}) · ${escapeHtml(curCallout.zone)}</strong>
          <span class="ma-verdict bad">${escapeHtml(curCallout.title)}</span>
        </div>
        <div class="ma-note">${escapeHtml(curCallout.detail)}</div>
      </div>

      <div class="ma-card">
        <div class="ma-card-top"><strong>${t("DETECTED PHISHING TECHNIQUES", "CHECKLIST TEKNIK PHISHING TERDETEKSI")}</strong></div>
        <ul class="ma-man-list">${active.techniques.map((tech) => `<li>⚠ ${escapeHtml(tech)}</li>`).join("")}</ul>
      </div>

      <div class="ma-mission-bar">
        <div>${t(
          "Click all <strong>3 yellow callouts (1)(2)(3)</strong> on the email to analyze every red flag, then claim the Phishing Flag!",
          "Klik semua <strong>3 lingkaran kuning (1)(2)(3)</strong> di atas email untuk membedah red flag, lalu klaim Flag Phishing!"
        )}</div>
        <button type="button" class="ma-claim-btn" id="btn-claim-phish">
          ${
            allSeen
              ? t("🏆 CLAIM PHISHING FLAG", "🏆 KLAIM FLAG PHISHING")
              : `🔎 ${t("INSPECT", "BUKA")} (${Object.keys(ui.phishInspected).length}/3) & ${t("CLAIM", "KLAIM")}`
          }
        </button>
      </div>
      ${ui.phishMsg ? `<div class="ma-feedback">${escapeHtml(ui.phishMsg)}</div>` : ""}
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>("[data-pcase]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.playClick();
      ui.phishCaseId = btn.dataset.pcase ?? "phish-1";
      ui.phishActiveCallout = 1;
      onUiChange();
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-pdot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.playClick();
      const num = Number(btn.dataset.pdot ?? "1");
      ui.phishActiveCallout = num;
      ui.phishInspected[num] = true;
      onUiChange();
    });
  });

  container.querySelector("#btn-claim-phish")?.addEventListener("click", () => {
    const fb = onSubmitFlag(active.flag);
    ui.phishMsg = fb.message;
    if (fb.ok) sfx.playPowerBoot();
    else sfx.playError();
    onUiChange();
  });
}

function renderCryptoCodeSite(
  container: HTMLElement,
  ui: ViewSitesUiState,
  bridge: LabBridge,
  onFlagEvent: (flag: string | null) => void,
  onUiChange: () => void
): void {
  const cRes = ui.cryptoResult ?? bridge.runCryptoSite(ui.cryptoMode, ui.cryptoText, ui.cryptoShift);
  const plainAlpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  const body =
    ui.cryptoTab === "crypto"
      ? `
        <form class="vs-http-form" id="vs-crypto-form">
          <div class="vs-query-bar">
            <select id="vs-c-mode">
              <option value="caesar_dec" ${ui.cryptoMode === "caesar_dec" ? "selected" : ""}>Caesar Decode (-shift)</option>
              <option value="caesar_enc" ${ui.cryptoMode === "caesar_enc" ? "selected" : ""}>Caesar Encode (+shift)</option>
              <option value="base64" ${ui.cryptoMode === "base64" ? "selected" : ""}>Base64 Encoding</option>
              <option value="sha256" ${ui.cryptoMode === "sha256" ? "selected" : ""}>SHA-256 Hashing</option>
              <option value="xor" ${ui.cryptoMode === "xor" ? "selected" : ""}>XOR Cipher (Hex)</option>
            </select>
            <input type="text" id="vs-c-text" value="${escapeAttr(ui.cryptoText)}" placeholder="${t("Enter text...", "Masukkan teks...")}" />
            <button type="submit" class="ma-claim-btn">${t("Process ▶", "Proses ▶")}</button>
          </div>
          <label class="vs-shift-row">
            <span>${t("Cipher Shift Key:", "Pergeseran Kunci (Shift):")} <strong>${ui.cryptoShift}</strong></span>
            <input type="range" id="vs-c-shift" min="1" max="25" value="${ui.cryptoShift}" />
          </label>
        </form>

        <div class="vs-cipher-strip">
          <div><span>${t("PLAIN:", "ASLI :")}</span><code>${plainAlpha}</code></div>
          <div><span>${t("SHIFT:", "GESER:")}</span><code style="color:#4ade80;">${escapeHtml(cRes.shift_alphabet)}</code></div>
        </div>

        <div class="ma-card">
          <div class="ma-card-top"><strong>${t("TRANSFORM OUTPUT", "HASIL TRANSFORMASI")}</strong><span class="ma-pill">${escapeHtml(cRes.mode.toUpperCase())}</span></div>
          <div class="ma-banner"><code>${escapeHtml(cRes.output_text)}</code></div>
          <div class="ma-note">${escapeHtml(cRes.explanation)}</div>
          ${cRes.unlocked_flag ? `<div class="agent-flag-pill">🏆 ${t("Flag Auto-Unlocked:", "Flag Terbuka Otomatis:")} <code>${escapeHtml(cRes.unlocked_flag)}</code></div>` : ""}
        </div>`
      : `
        <div class="ma-chips">
          <button type="button" class="ma-chip ${ui.codeLang === "python" ? "active" : ""}" data-clang="python">🐍 Python Sandbox</button>
          <button type="button" class="ma-chip ${ui.codeLang === "rust" ? "active" : ""}" data-clang="rust">🦀 Rust Sandbox</button>
        </div>
        <textarea class="vs-code-editor" id="vs-code-src" rows="7" spellcheck="false">${escapeHtml(ui.codeSource)}</textarea>
        <div class="vs-code-bar">
          <button type="button" class="ma-claim-btn" id="btn-run-code">▶ Run Code</button>
          <small>${t("100% safe inside Rust WASM sandbox (zero external network calls)", "100% aman di sandbox Rust WASM (tidak mengirim data keluar)")}</small>
        </div>
        ${
          ui.codeResult
            ? `<div class="vs-cli-mirror">
                 <div class="vs-cli-head">STDOUT (${escapeHtml(ui.codeResult.lang.toUpperCase())})</div>
                 <pre class="trace-json">${escapeHtml(ui.codeResult.stdout)}</pre>
                 <div class="ma-note" style="margin-top:6px;">${escapeHtml(ui.codeResult.note)}</div>
               </div>`
            : ""
        }`;

  container.innerHTML = `
    <div class="miniapp-wrap vs-wrap">
      <div class="ma-head">
        <div>
          <span class="ma-kicker">INTERACTIVE VIEW SITE · CRYPTOGRAPHY PLAYGROUND &amp; CODE RUNNER</span>
          <h3>🔐 ${t("Visual Cryptography &amp; <em>Mini Code Runner</em>", "Kriptografi Visual &amp; <em>Mini Code Runner</em>")}</h3>
        </div>
        <div class="ma-subtabs">
          <button type="button" class="ma-tab ${ui.cryptoTab === "crypto" ? "active" : ""}" data-ctab="crypto">🔐 ${t("Crypto Cipher", "Kripto Cipher")}</button>
          <button type="button" class="ma-tab ${ui.cryptoTab === "code" ? "active" : ""}" data-ctab="code">🐍/🦀 Code Runner</button>
        </div>
      </div>
      ${body}
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>("[data-ctab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.playClick();
      ui.cryptoTab = (btn.dataset.ctab as "crypto" | "code") ?? "crypto";
      onUiChange();
    });
  });

  const runCrypto = () => {
    const r = bridge.runCryptoSite(ui.cryptoMode, ui.cryptoText, ui.cryptoShift);
    ui.cryptoResult = r;
    if (r.unlocked_flag) sfx.playPowerBoot();
    else sfx.playClick();
    onFlagEvent(r.unlocked_flag);
    onUiChange();
  };

  container.querySelector("#vs-crypto-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    ui.cryptoMode = (container.querySelector("#vs-c-mode") as HTMLSelectElement).value;
    ui.cryptoText = (container.querySelector("#vs-c-text") as HTMLInputElement).value;
    ui.cryptoShift = Number((container.querySelector("#vs-c-shift") as HTMLInputElement).value);
    runCrypto();
  });

  container.querySelector("#vs-c-mode")?.addEventListener("change", (ev) => {
    ui.cryptoMode = (ev.target as HTMLSelectElement).value;
    runCrypto();
  });

  container.querySelector("#vs-c-shift")?.addEventListener("input", (ev) => {
    ui.cryptoShift = Number((ev.target as HTMLInputElement).value);
    runCrypto();
  });

  container.querySelectorAll<HTMLButtonElement>("[data-clang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.codeLang = (btn.dataset.clang as "python" | "rust") ?? "python";
      const en = getLang() === "en";
      ui.codeSource =
        ui.codeLang === "rust"
          ? en
            ? 'fn main() {\n    println!("Hello from CyberPress Rust WASM!");\n    println!("Ownership & Memory Safety: ACTIVE");\n}'
            : 'fn main() {\n    println!("Halo dari CyberPress Rust WASM!");\n    println!("Ownership & Memory Safety: AKTIF");\n}'
          : en
            ? '# Mini Cybersecurity Python Script\ntarget = "cyberpress.lab"\nprint("Scanning authorized target: " + target)\nprint("Connection status: SAFE")'
            : '# Mini Proyek Python Cybersecurity\ntarget = "cyberpress.lab"\nprint("Memindai target legal: " + target)\nprint("Status koneksi: AMAN")';
      ui.codeResult = null;
      onUiChange();
    });
  });

  container.querySelector("#vs-code-src")?.addEventListener("input", (ev) => {
    ui.codeSource = (ev.target as HTMLTextAreaElement).value;
  });

  container.querySelector("#btn-run-code")?.addEventListener("click", () => {
    const r = bridge.runMiniCodeSite(ui.codeLang, ui.codeSource);
    ui.codeResult = r;
    if (r.unlocked_flag) sfx.playPowerBoot();
    else if (r.ok) sfx.playSnap();
    else sfx.playError();
    onFlagEvent(r.unlocked_flag);
    onUiChange();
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
