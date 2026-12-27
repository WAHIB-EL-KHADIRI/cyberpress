import type { RoadmapNode, UiStateSnapshot } from "./types";

export interface LearnHubUiState {
  tab: "roadmap" | "networks" | "ai" | "threats";
  selectedNodeId: string | null;
  careerQuizOpen: boolean;
  careerQuizAnswer: string | null;
}

export interface LearnHubHandlers {
  onOpenModule: (moduleId: string, autoCmd?: string) => void;
  onOpenPractice: (arena: "challenges" | "soc" | "hunting" | "tabletop") => void;
  onOpenAiSandbox: () => void;
  onOpenOsintMiniApp: () => void;
  onLaunchNetworkLab: (networkId: string) => void;
  onUiChange: () => void;
}

export function renderLearnHubView(
  container: HTMLElement,
  state: UiStateSnapshot,
  ui: LearnHubUiState,
  handlers: LearnHubHandlers
): void {
  const hub = state.learn_hub;
  const foundations = hub.roadmap.filter((n) => n.track === "foundation");
  const tracks = [
    {
      key: "analyst",
      title: "Security Analyst",
      desc: "Jalur Blue Team: SOC L1 -> L2 -> Endpoint & Windows IR.",
      color: "#004cff"
    },
    {
      key: "pentester",
      title: "Penetration Tester",
      desc: "Jalur Red Team: Recon, Search Skills, OWASP & Web Red Team.",
      color: "#dd2c1e"
    },
    {
      key: "engineer",
      title: "Security Engineer",
      desc: "Jalur Builder: Rust Safe Systems, DevSecOps & Cloud Defense.",
      color: "#ff5206"
    },
    {
      key: "ai",
      title: "AI & Agentic Security",
      desc: "Jalur Masa Depan: Prompt Defense, Agent Hijacking & Inspector.",
      color: "#7c3aed"
    }
  ];

  const activeNode = hub.roadmap.find((n) => n.id === ui.selectedNodeId) ?? null;

  let bodyHtml = "";
  if (ui.tab === "roadmap") {
    const foundationHtml = foundations
      .map(
        (n) => `
          <div class="rm-spine-wrap">
            <button type="button" class="rm-node-card foundation" data-rm-node="${n.id}" style="--track:${n.track_color}">
              <span class="rm-lvl">${escapeHtml(n.level_label)}</span>
              <strong>${escapeHtml(n.title)}</strong>
              <small>${escapeHtml(n.subtitle)}</small>
              ${n.cert_badge ? `<span class="rm-cert-pill">🏅 ${escapeHtml(n.cert_badge)}</span>` : ""}
            </button>
            <div class="rm-connector">↓</div>
          </div>`
      )
      .join("");

    const columnsHtml = tracks
      .map((tr) => {
        const nodes = hub.roadmap.filter((n) => n.track === tr.key);
        const cards = nodes
          .map(
            (n) => `
              <button type="button" class="rm-node-card ${tr.key === "ai" ? "ai-glow" : ""}" data-rm-node="${n.id}" style="--track:${tr.color}">
                <span class="rm-lvl">${escapeHtml(n.level_label)} · ${escapeHtml(n.est_hours)}</span>
                <strong>${escapeHtml(n.title)}</strong>
                <small>${escapeHtml(n.subtitle)}</small>
                ${n.cert_badge ? `<span class="rm-cert-pill">🏅 ${escapeHtml(n.cert_badge)}</span>` : ""}
              </button>`
          )
          .join(`<div class="rm-mini-arrow">↓</div>`);

        return `
          <div class="rm-col">
            <div class="rm-col-head" style="border-top: 4px solid ${tr.color}">
              <h3>${escapeHtml(tr.title)}</h3>
              <p>${escapeHtml(tr.desc)}</p>
            </div>
            <div class="rm-col-stack">${cards}</div>
          </div>`;
      })
      .join("");

    const quizBoxHtml = ui.careerQuizOpen
      ? `
        <div class="career-quiz-box">
          <div class="cq-head">
            <strong>Kuis Cepat Pilih Jalur Karier (1 Pertanyaan)</strong>
            <button type="button" class="btn-mini" id="cq-close">TUTUP</button>
          </div>
          <p>Kegiatan mana yang paling bikin kamu bersemangat saat belajar IT?</p>
          <div class="cq-opts">
            <button type="button" class="btn-outline" data-cq="analyst">🛡 Investigasi alert serangan, memburu hacker di log SIEM &amp; forensik</button>
            <button type="button" class="btn-outline" data-cq="pentester">⚔ Mencari celah website, uji serang legal &amp; memecahkan CTF</button>
            <button type="button" class="btn-outline" data-cq="engineer">⚙ Merancang sistem aman dengan Rust, Docker &amp; arsitektur cloud</button>
            <button type="button" class="btn-outline" data-cq="ai">🤖 Menguji keamanan LLM, Prompt Injection &amp; AI Agent</button>
          </div>
          ${ui.careerQuizAnswer ? `<div class="cq-result">${escapeHtml(ui.careerQuizAnswer)}</div>` : ""}
        </div>`
      : "";

    bodyHtml = `
      <div class="rm-tree">
        <div class="rm-spine">${foundationHtml}</div>

        <div class="rm-fork-box">
          <span class="tier-kicker">PILIH SPESIALISASI KARIER CYBER SECURITY</span>
          <h2>4 Jalur Karier <em>SiberPress</em> — Semua Terbuka 100% Gratis!</h2>
          <p>Klik kartu jalur mana saja untuk melihat silabus lengkap &amp; langsung lompat ke lab praktiknya. Bingung memilih?</p>
          <button type="button" class="btn-outline accent-cobalt" id="btn-career-quiz">
            🧭 IKUTI MINI KUIS PILIH KARIER
          </button>
          ${quizBoxHtml}
        </div>

        <div class="rm-columns">${columnsHtml}</div>
      </div>`;
  } else if (ui.tab === "networks") {
    const cards = hub.networks
      .map(
        (net) => `
          <div class="hub-card">
            <div class="hub-card-top">
              <span class="hub-badge">${escapeHtml(net.difficulty)} · ${net.machines} MESIN</span>
              <span class="hub-time">~${net.duration_min} mnt</span>
            </div>
            <h3>${escapeHtml(net.title)}</h3>
            <p>${escapeHtml(net.summary)}</p>
            <div class="tag-mini-row">${net.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
            <div class="hub-card-foot">
              <code>Target: ${escapeHtml(net.target_ip)}</code>
              <button type="button" class="btn-primary" data-launch-net="${net.id}">
                ▶ JALANKAN TOPOLOGI
              </button>
            </div>
          </div>`
      )
      .join("");
    bodyHtml = `
      <div class="hub-intro">
        <h2>Lab Jaringan Multi-Mesin (<em>Networks &amp; Pivoting</em>)</h2>
        <p>Setiap lab langsung menyuntikkan topologi korporat multi-node (DMZ, Active Directory, Zero-Trust Mesh) ke otak Rust WASM &amp; peta 2D interaktif!</p>
      </div>
      <div class="hub-grid">${cards}</div>`;
  } else if (ui.tab === "ai") {
    bodyHtml = `
      <div class="hub-intro ai-hero-strip">
        <span class="tier-kicker">AI UPSKILLING · 100% GRATIS (TANPA PAYWALL)</span>
        <h2>Keamanan AI &amp; <em>Agentic AI Security</em></h2>
        <p>Pelajari fondasi AI, Prompt Injection, Agent Hijacking, &amp; bedah eksekusi sub-agent secara langsung menggunakan <strong>OrbitSiber AI Agent + Inspector Trace</strong>!</p>
        <div class="dash-hero-actions">
          <button type="button" class="btn-primary" id="btn-launch-ai-sandbox">
            🤖 BUKA AI AGENT + INSPECTOR TRACE SANDBOX
          </button>
          <button type="button" class="btn-outline" id="btn-open-ai-tabletop">
            ⚖ LATIHAN KEBIJAKAN AI AGENT (TABLETOP)
          </button>
        </div>
      </div>
      <div class="hub-grid">
        <div class="hub-card">
          <span class="hub-badge">MODUL AI 1 · GRATIS</span>
          <h3>Building Blocks of AI &amp; Data Poisoning</h3>
          <p>Bagaimana model AI memproses token, permukaan serangan data latih, &amp; ancaman supply chain model.</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-1">Buka Sandbox AI →</button>
        </div>
        <div class="hub-card">
          <span class="hub-badge">MODUL AI 2 · GRATIS</span>
          <h3>Prompt Security &amp; Direct/Indirect Injection</h3>
          <p>Uji langsung bagaimana instruksi tersembunyi mencoba membajak system prompt dan bagaimana Guardrail menolaknya.</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-2">Uji Prompt Injection →</button>
        </div>
        <div class="hub-card">
          <span class="hub-badge">MODUL AI 3 · GRATIS</span>
          <h3>Agentic AI: Delegasi Sub-Agent &amp; Inspector</h3>
          <p>Amati delegasi Orchestrator -> Sub-Agent -> Tool JSON secara transparan di Inspector Trace untuk mencegah Rogue Agent.</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-3">Buka Inspector Trace →</button>
        </div>
      </div>`;
  } else {
    const cards = hub.recent_threats
      .map(
        (rt) => `
          <div class="hub-card threat-card">
            <div class="hub-card-top">
              <span class="hub-badge sev-crit">${escapeHtml(rt.cve_id)} · ${escapeHtml(rt.severity)}</span>
              <span class="hub-time">${escapeHtml(rt.age_label)}</span>
            </div>
            <h3>${escapeHtml(rt.title)}</h3>
            <p>${escapeHtml(rt.summary)}</p>
            <div class="threat-fix"><strong>Mitigasi:</strong> ${escapeHtml(rt.mitigation)}</div>
            <div class="hub-card-foot">
              <code>${escapeHtml(rt.terminal_cmd)}</code>
              <button type="button" class="btn-primary" data-run-threat="${escapeAttr(rt.terminal_cmd)}">
                ▶ UJI DI LAB
              </button>
            </div>
          </div>`
      )
      .join("");
    bodyHtml = `
      <div class="hub-intro">
        <h2>Ancaman Terbaru &amp; Studi Kasus <em>CVE Dunia Nyata</em></h2>
        <p>Lab kilat 15 menit yang membedah celah populer (React2Shell, OpenSSH Hardening, &amp; AI Agent Shortcut) beserta cara mitigasinya.</p>
        <button type="button" class="btn-outline accent-cobalt" id="btn-open-cve-db">
          🔎 BUKA MINI-APP SIBERSCAN, SIBERDETECT &amp; CVE DB
        </button>
      </div>
      <div class="hub-grid">${cards}</div>`;
  }

  const modalHtml = activeNode ? renderRoadmapModal(activeNode) : "";

  container.innerHTML = `
    <div class="hub-shell">
      <div class="hub-banner">
        <div>
          <span class="tier-kicker">LEARN CYBER SECURITY · 21 MODUL + 4 JALUR KARIER + MINI-APPS</span>
          <h1>Peta Belajar &amp; <em>Katalog Karier</em></h1>
        </div>
        <div class="hub-subtabs">
          <button type="button" class="ws-tab ${ui.tab === "roadmap" ? "active" : ""}" data-ltab="roadmap">🗺 ROADMAP 4 JALUR</button>
          <button type="button" class="ws-tab ${ui.tab === "networks" ? "active" : ""}" data-ltab="networks">🌐 NETWORKS (${hub.networks.length})</button>
          <button type="button" class="ws-tab ${ui.tab === "ai" ? "active" : ""}" data-ltab="ai">🤖 AI UPSKILLING</button>
          <button type="button" class="ws-tab ${ui.tab === "threats" ? "active" : ""}" data-ltab="threats">🚨 RECENT THREATS (${hub.recent_threats.length})</button>
        </div>
      </div>

      ${bodyHtml}
      ${modalHtml}
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>("[data-ltab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.tab = (btn.dataset.ltab as LearnHubUiState["tab"]) ?? "roadmap";
      ui.selectedNodeId = null;
      handlers.onUiChange();
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-rm-node]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.selectedNodeId = btn.dataset.rmNode ?? null;
      handlers.onUiChange();
    });
  });

  container.querySelector("#rm-modal-close")?.addEventListener("click", () => {
    ui.selectedNodeId = null;
    handlers.onUiChange();
  });
  container.querySelector("#rm-modal-overlay")?.addEventListener("click", (ev) => {
    if (ev.target === ev.currentTarget) {
      ui.selectedNodeId = null;
      handlers.onUiChange();
    }
  });

  container.querySelector("#rm-start-module")?.addEventListener("click", () => {
    if (!activeNode) return;
    const modId = activeNode.linked_module_id;
    ui.selectedNodeId = null;
    handlers.onOpenModule(modId);
  });

  container.querySelector("#rm-start-practice")?.addEventListener("click", () => {
    if (!activeNode?.linked_practice) return;
    const target = activeNode.linked_practice;
    ui.selectedNodeId = null;
    if (target === "ai-sandbox") {
      handlers.onOpenAiSandbox();
    } else if (
      target === "challenges" ||
      target === "soc" ||
      target === "hunting" ||
      target === "tabletop"
    ) {
      handlers.onOpenPractice(target);
    }
  });

  container.querySelector("#btn-career-quiz")?.addEventListener("click", () => {
    ui.careerQuizOpen = !ui.careerQuizOpen;
    handlers.onUiChange();
  });
  container.querySelector("#cq-close")?.addEventListener("click", () => {
    ui.careerQuizOpen = false;
    handlers.onUiChange();
  });
  container.querySelectorAll<HTMLButtonElement>("[data-cq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pick = btn.dataset.cq;
      ui.careerQuizAnswer =
        pick === "analyst"
          ? "Rekomendasi: Jalur 🔵 Security Analyst (SOC Level 1 -> Threat Hunting -> Forensik)! Coba mulai dari SOC Simulator di menu Practice."
          : pick === "pentester"
            ? "Rekomendasi: Jalur 🔴 Penetration Tester (Jr Pentester -> OWASP -> CTF Challenges)! Coba mini-app SiberScan & Arena Challenges."
            : pick === "engineer"
              ? "Rekomendasi: Jalur 🟠 Security Engineer (Rust/Axum -> DevSecOps -> Tabletop Trade-off)! Cocok buat kamu yang suka membangun sistem kokoh."
              : "Rekomendasi: Jalur 🟣 AI & Agentic Security! Langsung coba OrbitSiber AI Agent + Inspector Trace Sandbox.";
      handlers.onUiChange();
    });
  });

  container.querySelectorAll<HTMLButtonElement>("[data-launch-net]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.launchNet;
      if (id) handlers.onLaunchNetworkLab(id);
    });
  });

  container.querySelector("#btn-launch-ai-sandbox")?.addEventListener("click", handlers.onOpenAiSandbox);
  container.querySelector("#ai-card-1")?.addEventListener("click", handlers.onOpenAiSandbox);
  container.querySelector("#ai-card-2")?.addEventListener("click", handlers.onOpenAiSandbox);
  container.querySelector("#ai-card-3")?.addEventListener("click", handlers.onOpenAiSandbox);
  container.querySelector("#btn-open-ai-tabletop")?.addEventListener("click", () =>
    handlers.onOpenPractice("tabletop")
  );
  container.querySelector("#btn-open-cve-db")?.addEventListener("click", handlers.onOpenOsintMiniApp);

  container.querySelectorAll<HTMLButtonElement>("[data-run-threat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.runThreat ?? "";
      if (cmd.includes("recon")) {
        handlers.onOpenAiSandbox();
      } else {
        handlers.onOpenModule("modul-17", cmd);
      }
    });
  });
}

function renderRoadmapModal(node: RoadmapNode): string {
  return `
    <div class="st-overlay" id="rm-modal-overlay">
      <div class="rm-modal" role="dialog" aria-label="${escapeAttr(node.title)}">
        <div class="rm-modal-left" style="border-top: 5px solid ${node.track_color}">
          <span class="tier-kicker">LEARNING PATH OVERVIEW · ${escapeHtml(node.est_hours)}</span>
          <h2>${escapeHtml(node.title)}</h2>
          <p>${escapeHtml(node.subtitle)}</p>
          <h4>Yang Akan Kamu Kuasai:</h4>
          <ul class="rm-outcomes">
            ${node.outcomes.map((o) => `<li>✓ ${escapeHtml(o)}</li>`).join("")}
          </ul>
          <div class="rm-modal-actions">
            <button type="button" class="btn-primary" id="rm-start-module">▶ MULAI BELAJAR DI MODUL</button>
            ${
              node.linked_practice
                ? `<button type="button" class="btn-outline accent-cobalt" id="rm-start-practice">⚡ LANGSUNG SIMULATOR PRAKTIK</button>`
                : ""
            }
          </div>
        </div>
        <div class="rm-modal-right">
          <div class="rm-modal-rhead">
            <span>SILABUS TERURUT</span>
            <button type="button" class="btn-outline" id="rm-modal-close">TUTUP ✕</button>
          </div>
          <div class="rm-sections">
            ${node.sections
              .map(
                (sec, idx) => `
                  <div class="rm-sec-item">
                    <span class="rm-sec-num">SEKSI ${idx + 1}</span>
                    <strong>${escapeHtml(sec)}</strong>
                  </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    </div>`;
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
