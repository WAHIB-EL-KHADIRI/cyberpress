import { sfx } from "./sfx";
import type { SimpleFeedback, UiStateSnapshot } from "./types";

export interface PracticeHubUiState {
  arena: "challenges" | "soc" | "hunting" | "tabletop";
  // Challenges filters
  ctfTeam: string;
  ctfDiff: string;
  ctfFeedback: string | null;
  // SOC Simulator state
  socMode: "triage" | "ciso";
  socSelectedAlertId: string;
  socDecisions: Record<string, { verdict: string; action: string; correct: boolean; note: string }>;
  socSiemQuery: string;
  socIpLookup: string;
  socStartTimeMs: number;
  // CISO 7-Incident game state
  cisoAssignments: Record<string, string>;
  cisoResultMsg: string | null;
  // Threat Hunting state
  huntStage1: string;
  huntStage2: string;
  huntStage3: string;
  huntVerdict: "proven" | "disproven" | "";
  huntReportMsg: string | null;
  // Tabletop state
  ttScenarioId: string;
  ttRoundIdx: number;
  ttSecurity: number;
  ttBusiness: number;
  ttCompliance: number;
  ttHistory: string[];
  ttFinished: boolean;
}

export interface PracticeHubHandlers {
  onSubmitFlag: (flag: string) => SimpleFeedback;
  onLaunchChallengeTerminal: (cmd: string) => void;
  onOpenOsintMiniApp: () => void;
  onOpenAiSandbox: () => void;
  onUiChange: () => void;
}

export function createInitialPracticeState(): PracticeHubUiState {
  return {
    arena: "soc",
    ctfTeam: "ALL",
    ctfDiff: "ALL",
    ctfFeedback: null,
    socMode: "triage",
    socSelectedAlertId: "al-101",
    socDecisions: {},
    socSiemQuery: "",
    socIpLookup: "",
    socStartTimeMs: Date.now(),
    cisoAssignments: {},
    cisoResultMsg: null,
    huntStage1: "",
    huntStage2: "",
    huntStage3: "",
    huntVerdict: "",
    huntReportMsg: null,
    ttScenarioId: "tt-ransomware",
    ttRoundIdx: 0,
    ttSecurity: 50,
    ttBusiness: 50,
    ttCompliance: 50,
    ttHistory: [],
    ttFinished: false
  };
}

export function renderPracticeHubView(
  container: HTMLElement,
  state: UiStateSnapshot,
  ui: PracticeHubUiState,
  handlers: PracticeHubHandlers
): void {
  let arenaHtml = "";
  if (ui.arena === "challenges") {
    arenaHtml = renderChallengesArena(state, ui);
  } else if (ui.arena === "soc") {
    arenaHtml = renderSocArena(state, ui);
  } else if (ui.arena === "hunting") {
    arenaHtml = renderHuntingArena(state, ui);
  } else {
    arenaHtml = renderTabletopArena(state, ui);
  }

  container.innerHTML = `
    <div class="hub-shell">
      <div class="hub-banner">
        <div>
          <span class="tier-kicker">PRACTICE ARENA · 100% GRATIS · 0 LIMIT · RUST WASM</span>
          <h1>Arena Latihan &amp; <em>Simulator Siber</em></h1>
        </div>
        <div class="hub-subtabs">
          <button type="button" class="ws-tab ${ui.arena === "soc" ? "active" : ""}" data-arena="soc">🛡 SOC SIMULATOR + CISO</button>
          <button type="button" class="ws-tab ${ui.arena === "hunting" ? "active" : ""}" data-arena="hunting">🎯 THREAT HUNTING</button>
          <button type="button" class="ws-tab ${ui.arena === "tabletop" ? "active" : ""}" data-arena="tabletop">⚖ TABLETOP EXERCISES</button>
          <button type="button" class="ws-tab ${ui.arena === "challenges" ? "active" : ""}" data-arena="challenges">🏴 CTF CHALLENGES</button>
        </div>
      </div>

      ${arenaHtml}
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>("[data-arena]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.arena = (btn.dataset.arena as PracticeHubUiState["arena"]) ?? "soc";
      handlers.onUiChange();
    });
  });

  bindPracticeEvents(container, state, ui, handlers);
}

function renderChallengesArena(state: UiStateSnapshot, ui: PracticeHubUiState): string {
  const list = state.practice_hub.challenges.filter((c) => {
    if (ui.ctfTeam !== "ALL" && c.team !== ui.ctfTeam) return false;
    if (ui.ctfDiff !== "ALL" && c.difficulty !== ui.ctfDiff) return false;
    return true;
  });

  const cards = list
    .map(
      (c) => `
        <div class="hub-card">
          <div class="hub-card-top">
            <span class="hub-badge">${escapeHtml(c.team)} · ${escapeHtml(c.difficulty)}</span>
            <span class="mission-xp">+${c.xp} XP</span>
          </div>
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.prompt)}</p>
          <div class="flag-mask">Format: <code>${escapeHtml(c.flag_pattern)}</code></div>
          <div class="hub-card-foot">
            <button type="button" class="btn-outline" data-ctf-launch="${escapeAttr(c.id)}">
              ▶ BUKA LAB TARGET
            </button>
            <button type="button" class="btn-mini" data-ctf-hint="${escapeAttr(c.hint)}">💡 HINT</button>
          </div>
        </div>`
    )
    .join("");

  return `
    <div class="hub-intro">
      <h2>CTF Challenges — <em>Uji Diri Tanpa Tuntunan!</em></h2>
      <p>Berbeda dari Walkthrough, di sini kamu memecahkan masalah sendiri seperti pentester &amp; defender sungguhan.</p>
      <div class="ctf-toolbar">
        <select id="ctf-team">
          <option value="ALL" ${ui.ctfTeam === "ALL" ? "selected" : ""}>Semua Tim (Red/Blue/Purple/AI)</option>
          <option value="RED" ${ui.ctfTeam === "RED" ? "selected" : ""}>Red Team</option>
          <option value="BLUE" ${ui.ctfTeam === "BLUE" ? "selected" : ""}>Blue Team</option>
          <option value="PURPLE" ${ui.ctfTeam === "PURPLE" ? "selected" : ""}>Purple Team</option>
          <option value="AI" ${ui.ctfTeam === "AI" ? "selected" : ""}>AI Security</option>
        </select>
        <select id="ctf-diff">
          <option value="ALL" ${ui.ctfDiff === "ALL" ? "selected" : ""}>Semua Tingkat</option>
          <option value="Easy" ${ui.ctfDiff === "Easy" ? "selected" : ""}>Easy</option>
          <option value="Medium" ${ui.ctfDiff === "Medium" ? "selected" : ""}>Medium</option>
          <option value="Hard" ${ui.ctfDiff === "Hard" ? "selected" : ""}>Hard</option>
        </select>
        <form id="ctf-flag-form" class="ctf-flag-form">
          <input type="text" id="ctf-flag-input" placeholder="Submit FLAG{...} Challenge di sini" />
          <button type="submit" class="btn-primary">VERIFIKASI FLAG</button>
        </form>
      </div>
      ${ui.ctfFeedback ? `<div class="flag-fb ok">${escapeHtml(ui.ctfFeedback)}</div>` : ""}
    </div>
    <div class="hub-grid">${cards}</div>`;
}

function renderSocArena(state: UiStateSnapshot, ui: PracticeHubUiState): string {
  const alerts = state.practice_hub.soc_alerts;
  const closedCount = Object.keys(ui.socDecisions).length;
  const tpCount = Object.values(ui.socDecisions).filter((d) => d.verdict === "TP").length;
  const fpCount = Object.values(ui.socDecisions).filter((d) => d.verdict === "FP").length;
  const correctCount = Object.values(ui.socDecisions).filter((d) => d.correct).length;
  const acc = closedCount > 0 ? Math.round((correctCount / closedCount) * 100) : 100;
  const elapsedMin = Math.max(1, Math.round((Date.now() - ui.socStartTimeMs) / 60000));

  const modeBar = `
    <div class="soc-mode-bar">
      <button type="button" class="btn-outline ${ui.socMode === "triage" ? "active-solid" : ""}" data-soc-mode="triage">
        🚨 MODE 1: LIVE ALERT TRIAGE &amp; SIEM (${closedCount}/${alerts.length})
      </button>
      <button type="button" class="btn-outline ${ui.socMode === "ciso" ? "active-solid" : ""}" data-soc-mode="ciso">
        🏢 MODE 2: GAME CISO 7 INSIDEN (SIBERSECURE!)
      </button>
    </div>`;

  if (ui.socMode === "ciso") {
    const roles = state.practice_hub.ciso_roles;
    const incidentsHtml = state.practice_hub.ciso_incidents
      .map((inc) => {
        const picked = ui.cisoAssignments[inc.id] ?? "";
        return `
          <div class="ciso-node">
            <div class="ciso-zone">${escapeHtml(inc.zone)}</div>
            <h4>${escapeHtml(inc.title)}</h4>
            <p>${escapeHtml(inc.description)}</p>
            <select class="ciso-select" data-ciso-inc="${inc.id}">
              <option value="">-- Tugaskan Spesialis --</option>
              ${roles
                .map((r) => `<option value="${escapeAttr(r)}" ${picked === r ? "selected" : ""}>${escapeHtml(r)}</option>`)
                .join("")}
            </select>
          </div>`;
      })
      .join("");

    return `
      ${modeBar}
      <div class="soc-panel">
        <div class="soc-panel-head">
          <div>
            <h2>Selamat Datang di <em>SiberSecure!</em> (Simulasi CISO — 7 Insiden Serentak)</h2>
            <p>Bayangkan kamu adalah CISO perusahaan. 7 insiden terjadi bersamaan! Tugaskan peran tim siber paling tepat pada setiap lokasi untuk membuka <code>FLAG{CISO_TIM_SIBER_KOMPAK}</code>.</p>
          </div>
          <button type="button" class="btn-primary" id="btn-grade-ciso">✓ PERIKSA PENUGASAN TIM (7/7)</button>
        </div>
        ${ui.cisoResultMsg ? `<div class="flag-fb ${ui.cisoResultMsg.includes("SEMPURNA") ? "ok" : "err"}">${escapeHtml(ui.cisoResultMsg)}</div>` : ""}
        <div class="ciso-grid">${incidentsHtml}</div>
      </div>`;
  }

  const activeAlert = alerts.find((a) => a.id === ui.socSelectedAlertId) ?? alerts[0];
  const activeDec = ui.socDecisions[activeAlert.id];
  const ipMatch = state.learn_hub.scan_hosts.find(
    (h) => h.ip === ui.socIpLookup.trim() || h.ip === activeAlert.source_ip
  );
  const siemFiltered = alerts.filter((a) => {
    if (!ui.socSiemQuery.trim()) return true;
    const q = ui.socSiemQuery.toLowerCase();
    return a.siem_log.toLowerCase().includes(q) || a.source_ip.includes(q) || a.title.toLowerCase().includes(q);
  });

  return `
    ${modeBar}
    <div class="soc-kpis">
      <div class="kpi-box"><span>TOTAL ALERT</span><strong>${alerts.length}</strong></div>
      <div class="kpi-box"><span>DITUTUP</span><strong>${closedCount}/${alerts.length}</strong></div>
      <div class="kpi-box"><span>TP / FP</span><strong>${tpCount} TP · ${fpCount} FP</strong></div>
      <div class="kpi-box"><span>AKURASI TRIAGE</span><strong>${acc}%</strong></div>
      <div class="kpi-box"><span>MTTR SESI</span><strong>~${elapsedMin} mnt</strong></div>
    </div>

    <div class="soc-grid">
      <div class="soc-queue">
        <h4>ANTREAN ALERT SOC (KLIK UNTUK INVESTIGASI)</h4>
        ${alerts
          .map((a) => {
            const dec = ui.socDecisions[a.id];
            return `
              <button type="button" class="alert-item ${a.id === activeAlert.id ? "active" : ""} ${dec ? "closed" : ""}" data-alert-id="${a.id}">
                <div class="alert-top">
                  <span class="sev-pill sev-${a.severity.toLowerCase()}">${escapeHtml(a.severity)}</span>
                  <span class="alert-time">${escapeHtml(a.timestamp)}</span>
                  ${dec ? `<span class="dec-pill ${dec.correct ? "ok" : "err"}">${dec.verdict} ${dec.correct ? "✓" : "✕"}</span>` : ""}
                </div>
                <strong>${escapeHtml(a.title)}</strong>
                <small>${escapeHtml(a.target_asset)} · IP ${escapeHtml(a.source_ip)}</small>
              </button>`;
          })
          .join("")}
      </div>

      <div class="soc-workbench">
        <div class="soc-card">
          <div class="soc-card-head">
            <span class="sev-pill sev-${activeAlert.severity.toLowerCase()}">${escapeHtml(activeAlert.severity)} · ${escapeHtml(activeAlert.alert_type)}</span>
            <code>${escapeHtml(activeAlert.id)}</code>
          </div>
          <h3>${escapeHtml(activeAlert.title)}</h3>
          <div class="siem-code-box"><strong>SIEM Log:</strong><br/><code>${escapeHtml(activeAlert.siem_log)}</code></div>

          <div class="soc-steps-box">
            <strong>Yang Perlu Kamu Lakukan (4 Langkah SOC L1):</strong>
            1) Cek IP <code>${escapeHtml(activeAlert.source_ip)}</code> di IP Hunter &amp; Asset Inventory ->
            2) Tentukan True Positive / False Positive ->
            3) Pilih Aksi &amp; Eskalasi ->
            4) Tutup semua 5 alert dengan akurasi minimal 80%!
          </div>

          <div class="soc-triage-form">
            <label>
              <span>KEPUTUSAN VERDICT</span>
              <select id="soc-verdict">
                <option value="TP">True Positive (Serangan Nyata!)</option>
                <option value="FP">False Positive (Aktivitas Aman/Resmi)</option>
              </select>
            </label>
            <label>
              <span>AKSI RESPONS &amp; ESKALASI</span>
              <select id="soc-action">
                <option value="block_escalate">Blokir IP di Firewall &amp; Eskalasi SOC L2</option>
                <option value="escalate_cirt">Isolasi Endpoint &amp; Eskalasi ke CIRT</option>
                <option value="close_benign">Tutup Tiket (Aktivitas Sah / Benign)</option>
              </select>
            </label>
            <button type="button" class="btn-primary" id="btn-submit-triage">SIMPAN KEPUTUSAN TRIAGE</button>
          </div>
          ${activeDec ? `<div class="flag-fb ${activeDec.correct ? "ok" : "err"}">${escapeHtml(activeDec.note)}</div>` : ""}
        </div>

        <div class="soc-tools-row">
          <div class="soc-card">
            <h4>🔎 IP HUNTER (REPUTASI IP)</h4>
            <div class="ip-hunter-bar">
              <input type="text" id="soc-ip-input" value="${escapeAttr(ui.socIpLookup || activeAlert.source_ip)}" placeholder="Masukkan IP..." />
              <button type="button" class="btn-outline" id="btn-ip-hunt">CEK IP</button>
            </div>
            ${
              ipMatch
                ? `<div class="ip-result"><strong>${escapeHtml(ipMatch.ip)}</strong> (${escapeHtml(ipMatch.org)}) — ${escapeHtml(ipMatch.note)}</div>`
                : `<div class="ip-result">IP internal atau tidak terindeks publik — cocokkan di Asset Inventory!</div>`
            }
          </div>

          <div class="soc-card">
            <h4>📚 PLAYBOOK &amp; ASSET INVENTORY</h4>
            <ul class="soc-ref-list">
              ${state.practice_hub.soc_assets.map((x) => `<li><code>${escapeHtml(x)}</code></li>`).join("")}
            </ul>
            <ul class="soc-ref-list">
              ${state.practice_hub.soc_playbooks.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="soc-card">
          <h4>📊 SIEM LOG EXPLORER (CARI LOG REAL-TIME)</h4>
          <input type="search" id="soc-siem-search" class="full-input" value="${escapeAttr(ui.socSiemQuery)}" placeholder="Filter log SIEM (cth: 185.220, invoice, backup, CHG-2026)..." />
          <div class="siem-log-stream">
            ${siemFiltered.map((a) => `<div>[${escapeHtml(a.timestamp)}] ${escapeHtml(a.siem_log)}</div>`).join("")}
          </div>
        </div>
      </div>
    </div>`;
}

function renderHuntingArena(state: UiStateSnapshot, ui: PracticeHubUiState): string {
  const h = state.practice_hub.hunt_scenario;
  return `
    <div class="hunt-grid">
      <div class="soc-card">
        <div class="soc-card-head">
          <span class="sev-pill sev-medium">${escapeHtml(h.tlp)}</span>
          <span>THREAT INTEL BRIEFING</span>
        </div>
        <h3>${escapeHtml(h.title)}</h3>
        <p>${escapeHtml(h.summary)}</p>
        <div class="analogy-box"><strong>${escapeHtml(h.hypothesis)}</strong></div>

        <h4>Host-Based IOCs</h4>
        <ul class="soc-ref-list">${h.host_iocs.map((i) => `<li><code>${escapeHtml(i)}</code></li>`).join("")}</ul>
        <h4>Network-Based IOCs</h4>
        <ul class="soc-ref-list">${h.network_iocs.map((i) => `<li><code>${escapeHtml(i)}</code></li>`).join("")}</ul>
        <h4>SIEM Telemetry Logs</h4>
        <div class="siem-log-stream">${h.siem_logs.map((l) => `<div>${escapeHtml(l)}</div>`).join("")}</div>
      </div>

      <div class="soc-card">
        <h3>⏱ Interactive 3-Stage Attack Chain <em>Timeline Builder</em></h3>
        <p class="hw-sub" style="color:var(--ink-secondary);margin-bottom:12px;">Susun rantai serangan dari bukti SIEM di sebelah kiri untuk membuktikan atau membantah hipotesis!</p>

        <div class="timeline-slots">
          <label class="tl-slot">
            <span>STAGE 1 OF 3 · INITIAL ACCESS</span>
            <select id="hunt-s1">
              <option value="">-- Pilih Bukti Stage 1 --</option>
              ${h.stage1_options
                .map((o) => `<option value="${o.id}" ${ui.huntStage1 === o.id ? "selected" : ""}>${escapeHtml(o.label)} [${escapeHtml(o.mitre)}]</option>`)
                .join("")}
            </select>
          </label>
          <div class="tl-arrow">↓</div>
          <label class="tl-slot">
            <span>STAGE 2 OF 3 · PERSISTENCE</span>
            <select id="hunt-s2">
              <option value="">-- Pilih Bukti Stage 2 --</option>
              ${h.stage2_options
                .map((o) => `<option value="${o.id}" ${ui.huntStage2 === o.id ? "selected" : ""}>${escapeHtml(o.label)} [${escapeHtml(o.mitre)}]</option>`)
                .join("")}
            </select>
          </label>
          <div class="tl-arrow">↓</div>
          <label class="tl-slot">
            <span>STAGE 3 OF 3 · EXFILTRATION</span>
            <select id="hunt-s3">
              <option value="">-- Pilih Bukti Stage 3 --</option>
              ${h.stage3_options
                .map((o) => `<option value="${o.id}" ${ui.huntStage3 === o.id ? "selected" : ""}>${escapeHtml(o.label)} [${escapeHtml(o.mitre)}]</option>`)
                .join("")}
            </select>
          </label>
        </div>

        <div class="hunt-verdict-row">
          <span>Apakah hipotesis terbukti?</span>
          <button type="button" class="btn-outline ${ui.huntVerdict === "proven" ? "active-solid" : ""}" data-hverdict="proven">✓ PROVEN (TERBUKTI)</button>
          <button type="button" class="btn-outline ${ui.huntVerdict === "disproven" ? "active-solid" : ""}" data-hverdict="disproven">✕ DISPROVEN</button>
        </div>

        <button type="button" class="btn-primary" id="btn-submit-hunt" style="width:100%;margin-top:12px;">
          📊 KIRIM THREAT HUNT REPORT &amp; HITUNG AKURASI MITRE
        </button>

        ${ui.huntReportMsg ? `<div class="flag-fb ${ui.huntReportMsg.includes("100%") ? "ok" : "err"}">${escapeHtml(ui.huntReportMsg)}</div>` : ""}
      </div>
    </div>`;
}

function renderTabletopArena(state: UiStateSnapshot, ui: PracticeHubUiState): string {
  const sc = state.practice_hub.tabletops.find((t) => t.id === ui.ttScenarioId) ?? state.practice_hub.tabletops[0];
  const round = sc.rounds[ui.ttRoundIdx];

  const scTabs = state.practice_hub.tabletops
    .map(
      (t) => `<button type="button" class="btn-outline ${t.id === sc.id ? "active-solid" : ""}" data-tt-sc="${t.id}">${escapeHtml(t.title)}</button>`
    )
    .join("");

  const metersHtml = `
    <div class="tt-meters">
      <div class="tt-meter"><span>🛡 KEAMANAN</span><strong>${ui.ttSecurity}/100</strong><div class="wm-track"><div class="wm-fill" style="width:${Math.max(0, Math.min(100, ui.ttSecurity))}%"></div></div></div>
      <div class="tt-meter"><span>💼 BISNIS</span><strong>${ui.ttBusiness}/100</strong><div class="wm-track"><div class="wm-fill" style="width:${Math.max(0, Math.min(100, ui.ttBusiness))}%"></div></div></div>
      <div class="tt-meter"><span>⚖ KEPATUHAN</span><strong>${ui.ttCompliance}/100</strong><div class="wm-track"><div class="wm-fill" style="width:${Math.max(0, Math.min(100, ui.ttCompliance))}%"></div></div></div>
    </div>`;

  const body = ui.ttFinished || !round
    ? `
      <div class="tt-debrief">
        <h3>📋 Laporan Debriefing Tabletop Selesai!</h3>
        <p>Skor Akhir — Keamanan: <strong>${ui.ttSecurity}</strong> · Bisnis: <strong>${ui.ttBusiness}</strong> · Kepatuhan: <strong>${ui.ttCompliance}</strong>.</p>
        <div class="tt-log">${ui.ttHistory.map((h) => `<p>• ${escapeHtml(h)}</p>`).join("")}</div>
        <button type="button" class="btn-primary" id="btn-tt-restart">ULANGI SIMULASI TABLETOP</button>
      </div>`
    : `
      <div class="tt-round-card">
        <div class="soc-card-head">
          <span class="sev-pill sev-high">BABAK ${round.round_num}/${sc.rounds.length} · INJECT: ${escapeHtml(round.inject_from)}</span>
          <span>PERAN: ${escapeHtml(sc.role)}</span>
        </div>
        <p class="tt-situation">${escapeHtml(round.situation)}</p>
        <div class="tt-choices">
          ${round.choices
            .map(
              (ch) => `<button type="button" class="quiz-opt" data-tt-choice="${ch.id}">
                <span class="opt-letter">▶</span>
                <span>${escapeHtml(ch.label)}</span>
              </button>`
            )
            .join("")}
        </div>
      </div>`;

  return `
    <div class="soc-panel">
      <div class="soc-mode-bar">${scTabs}</div>
      ${metersHtml}
      ${body}
      ${
        !ui.ttFinished && ui.ttHistory.length > 0
          ? `<div class="tt-prev-note"><strong>Dampak keputusan sebelumnya:</strong> ${escapeHtml(ui.ttHistory[ui.ttHistory.length - 1])}</div>`
          : ""
      }
    </div>`;
}

function bindPracticeEvents(
  container: HTMLElement,
  state: UiStateSnapshot,
  ui: PracticeHubUiState,
  handlers: PracticeHubHandlers
): void {
  // Challenges events
  container.querySelector("#ctf-team")?.addEventListener("change", (ev) => {
    ui.ctfTeam = (ev.target as HTMLSelectElement).value;
    handlers.onUiChange();
  });
  container.querySelector("#ctf-diff")?.addEventListener("change", (ev) => {
    ui.ctfDiff = (ev.target as HTMLSelectElement).value;
    handlers.onUiChange();
  });
  container.querySelectorAll<HTMLButtonElement>("[data-ctf-hint]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.ctfFeedback = `💡 Petunjuk: ${btn.dataset.ctfHint ?? ""}`;
      handlers.onUiChange();
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-ctf-launch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.ctfLaunch;
      if (id === "ctf-5") {
        handlers.onOpenOsintMiniApp();
      } else if (id === "ctf-6") {
        handlers.onOpenAiSandbox();
      } else {
        const ch = state.practice_hub.challenges.find((c) => c.id === id);
        if (ch) handlers.onLaunchChallengeTerminal(ch.starter_cmd);
      }
    });
  });
  container.querySelector("#ctf-flag-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const input = container.querySelector("#ctf-flag-input") as HTMLInputElement;
    if (!input.value.trim()) return;
    const res = handlers.onSubmitFlag(input.value.trim());
    ui.ctfFeedback = res.message;
    if (res.ok) sfx.playPowerBoot();
    else sfx.playError();
    handlers.onUiChange();
  });

  // SOC Simulator events
  container.querySelectorAll<HTMLButtonElement>("[data-soc-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.socMode = (btn.dataset.socMode as "triage" | "ciso") ?? "triage";
      handlers.onUiChange();
    });
  });
  container.querySelectorAll<HTMLButtonElement>("[data-alert-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.socSelectedAlertId = btn.dataset.alertId ?? "al-101";
      ui.socIpLookup = "";
      handlers.onUiChange();
    });
  });
  container.querySelector("#btn-ip-hunt")?.addEventListener("click", () => {
    const inp = container.querySelector("#soc-ip-input") as HTMLInputElement;
    ui.socIpLookup = inp.value.trim();
    sfx.playClick();
    handlers.onUiChange();
  });
  container.querySelector("#soc-siem-search")?.addEventListener("input", (ev) => {
    ui.socSiemQuery = (ev.target as HTMLInputElement).value;
    handlers.onUiChange();
  });
  container.querySelector("#btn-submit-triage")?.addEventListener("click", () => {
    const alert = state.practice_hub.soc_alerts.find((a) => a.id === ui.socSelectedAlertId);
    if (!alert) return;
    const verdict = (container.querySelector("#soc-verdict") as HTMLSelectElement).value;
    const action = (container.querySelector("#soc-action") as HTMLSelectElement).value;
    const correct = verdict === alert.expected_verdict && action === alert.expected_action;
    let note = `${correct ? "✓ TEPAT!" : "✕ KURANG TEPAT:"} ${alert.explanation}`;
    ui.socDecisions[alert.id] = { verdict, action, correct, note };
    if (correct) sfx.playSnap();
    else sfx.playError();

    const total = state.practice_hub.soc_alerts.length;
    const done = Object.keys(ui.socDecisions).length;
    const right = Object.values(ui.socDecisions).filter((d) => d.correct).length;
    if (done === total && right >= 4) {
      const fb = handlers.onSubmitFlag("FLAG{SOC_ANALYST_L1_TRIAGE}");
      ui.socDecisions[alert.id].note += ` | 🏆 ${fb.message}`;
      sfx.playPowerBoot();
    }
    handlers.onUiChange();
  });

  // CISO 7-Incident game events
  container.querySelectorAll<HTMLSelectElement>("[data-ciso-inc]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const id = sel.dataset.cisoInc;
      if (id) ui.cisoAssignments[id] = sel.value;
    });
  });
  container.querySelector("#btn-grade-ciso")?.addEventListener("click", () => {
    const incidents = state.practice_hub.ciso_incidents;
    let right = 0;
    for (const inc of incidents) {
      if (ui.cisoAssignments[inc.id] === inc.expected_role) right++;
    }
    if (right === incidents.length) {
      const fb = handlers.onSubmitFlag("FLAG{CISO_TIM_SIBER_KOMPAK}");
      ui.cisoResultMsg = `SEMPURNA (7/7)! Seluruh spesialis tim siber tertempatkan tepat! ${fb.message}`;
      sfx.playPowerBoot();
    } else {
      ui.cisoResultMsg = `Skor saat ini: ${right}/7 benar. Cek ulang peran SOC L1 (triase awal), SOC L2 (malware), CERT (ransomware), GRC (PCI-DSS), Pentester (uji serang), SOC Engineer (SIEM), & CISO (direksi)!`;
      sfx.playError();
    }
    handlers.onUiChange();
  });

  // Threat Hunting events
  container.querySelector("#hunt-s1")?.addEventListener("change", (ev) => {
    ui.huntStage1 = (ev.target as HTMLSelectElement).value;
  });
  container.querySelector("#hunt-s2")?.addEventListener("change", (ev) => {
    ui.huntStage2 = (ev.target as HTMLSelectElement).value;
  });
  container.querySelector("#hunt-s3")?.addEventListener("change", (ev) => {
    ui.huntStage3 = (ev.target as HTMLSelectElement).value;
  });
  container.querySelectorAll<HTMLButtonElement>("[data-hverdict]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.huntVerdict = (btn.dataset.hverdict as "proven" | "disproven") ?? "";
      handlers.onUiChange();
    });
  });
  container.querySelector("#btn-submit-hunt")?.addEventListener("click", () => {
    const h = state.practice_hub.hunt_scenario;
    let score = 0;
    if (ui.huntStage1 === h.correct_stage1) score += 25;
    if (ui.huntStage2 === h.correct_stage2) score += 25;
    if (ui.huntStage3 === h.correct_stage3) score += 25;
    if ((ui.huntVerdict === "proven") === h.hypothesis_proven) score += 25;
    if (score === 100) {
      const fb = handlers.onSubmitFlag(h.flag);
      ui.huntReportMsg = `AKURASI MITRE ATT&CK 100%! Attack Chain (T1566 -> T1053.003 -> T1048) & Hipotesis TERBUKTI! ${fb.message}`;
      sfx.playPowerBoot();
    } else {
      ui.huntReportMsg = `Akurasi MITRE saat ini: ${score}%. Teliti ulang log SIEM: cari lampiran phishing (Stage 1), cron tersembunyi (Stage 2), dan DNS exfil 185.220.101.44 (Stage 3)!`;
      sfx.playError();
    }
    handlers.onUiChange();
  });

  // Tabletop events
  container.querySelectorAll<HTMLButtonElement>("[data-tt-sc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.ttScenarioId = btn.dataset.ttSc ?? "tt-ransomware";
      ui.ttRoundIdx = 0;
      ui.ttSecurity = 50;
      ui.ttBusiness = 50;
      ui.ttCompliance = 50;
      ui.ttHistory = [];
      ui.ttFinished = false;
      handlers.onUiChange();
    });
  });
  container.querySelector("#btn-tt-restart")?.addEventListener("click", () => {
    ui.ttRoundIdx = 0;
    ui.ttSecurity = 50;
    ui.ttBusiness = 50;
    ui.ttCompliance = 50;
    ui.ttHistory = [];
    ui.ttFinished = false;
    handlers.onUiChange();
  });
  container.querySelectorAll<HTMLButtonElement>("[data-tt-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sc = state.practice_hub.tabletops.find((t) => t.id === ui.ttScenarioId);
      const round = sc?.rounds[ui.ttRoundIdx];
      const choice = round?.choices.find((c) => c.id === btn.dataset.ttChoice);
      if (!sc || !round || !choice) return;
      ui.ttSecurity = Math.max(0, Math.min(100, ui.ttSecurity + choice.security_delta));
      ui.ttBusiness = Math.max(0, Math.min(100, ui.ttBusiness + choice.business_delta));
      ui.ttCompliance = Math.max(0, Math.min(100, ui.ttCompliance + choice.compliance_delta));
      ui.ttHistory.push(`Babak ${round.round_num}: ${choice.outcome}`);
      sfx.playSnap();
      ui.ttRoundIdx += 1;
      if (ui.ttRoundIdx >= sc.rounds.length) {
        ui.ttFinished = true;
        if (ui.ttSecurity >= 60 && ui.ttBusiness >= 50 && ui.ttCompliance >= 60) {
          const fb = handlers.onSubmitFlag(sc.flag);
          ui.ttHistory.push(`🏆 ${fb.message}`);
          sfx.playPowerBoot();
        }
      }
      handlers.onUiChange();
    });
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
