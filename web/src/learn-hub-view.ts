import { getLang, t } from "./i18n";
import type { RoadmapNode, UiStateSnapshot } from "./types";

export interface LearnHubUiState {
  tab: "roadmap" | "networks" | "ai" | "threats";
  selectedNodeId: string | null;
  careerQuizOpen: boolean;
  careerQuizAnswer: string | null;
  careerQuizPick: "analyst" | "pentester" | "engineer" | "ai" | null;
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
  const lang = getLang();
  const hub = state.learn_hub;
  const foundations = hub.roadmap.filter((n) => n.track === "foundation");
  const tracks = [
    {
      key: "analyst",
      title: "Security Analyst",
      desc: t(
        "Blue Team Track: SOC L1 -> L2 -> Endpoint & Windows IR.",
        "Jalur Blue Team: SOC L1 -> L2 -> Endpoint & Windows IR."
      ),
      color: "#004cff"
    },
    {
      key: "pentester",
      title: "Penetration Tester",
      desc: t(
        "Red Team Track: Recon, Search Skills, OWASP & Web Red Team.",
        "Jalur Red Team: Recon, Search Skills, OWASP & Web Red Team."
      ),
      color: "#dd2c1e"
    },
    {
      key: "engineer",
      title: "Security Engineer",
      desc: t(
        "Builder Track: Rust Safe Systems, DevSecOps & Cloud Defense.",
        "Jalur Builder: Rust Safe Systems, DevSecOps & Cloud Defense."
      ),
      color: "#ff5206"
    },
    {
      key: "ai",
      title: "AI & Agentic Security",
      desc: t(
        "Future Track: Prompt Defense, Agent Hijacking & Inspector Trace.",
        "Jalur Masa Depan: Prompt Defense, Agent Hijacking & Inspector."
      ),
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
            <strong>${t("Quick Career Track Quiz (1 Question)", "Kuis Cepat Pilih Jalur Karier (1 Pertanyaan)")}</strong>
            <button type="button" class="btn-mini" id="cq-close">${t("CLOSE", "TUTUP")}</button>
          </div>
          <p>${t("Which hands-on activity excites you most when learning IT & Security?", "Kegiatan mana yang paling bikin kamu bersemangat saat belajar IT?")}</p>
          <div class="cq-opts">
            <button type="button" class="btn-outline" data-cq="analyst">🛡 ${t("Investigating attack alerts, hunting adversaries in SIEM logs & forensics", "Investigasi alert serangan, memburu hacker di log SIEM & forensik")}</button>
            <button type="button" class="btn-outline" data-cq="pentester">⚔ ${t("Finding web vulnerabilities, ethical pentesting & solving CTF challenges", "Mencari celah website, uji serang legal & memecahkan CTF")}</button>
            <button type="button" class="btn-outline" data-cq="engineer">⚙ ${t("Building secure systems with Rust, Docker & resilient cloud architecture", "Merancang sistem aman dengan Rust, Docker & arsitektur cloud")}</button>
            <button type="button" class="btn-outline" data-cq="ai">🤖 ${t("Red-teaming LLMs, Prompt Injection defense & Agentic AI Security", "Menguji keamanan LLM, Prompt Injection & AI Agent")}</button>
          </div>
          ${
            ui.careerQuizAnswer
              ? `<div class="cq-result">
                   <div>${escapeHtml(ui.careerQuizAnswer)}</div>
                   <button type="button" class="btn-primary" id="cq-launch-rec" style="margin-top:8px;">
                     ▶ ${t("START RECOMMENDED TRACK NOW", "MULAI JALUR REKOMENDASI SEKARANG")}
                   </button>
                 </div>`
              : ""
          }
        </div>`
      : "";

    bodyHtml = `
      <div class="rm-tree">
        <div class="rm-spine">${foundationHtml}</div>

        <div class="rm-fork-box">
          <span class="tier-kicker">${t("CHOOSE YOUR CYBERSECURITY SPECIALIZATION", "PILIH SPESIALISASI KARIER CYBER SECURITY")}</span>
          <h2>${
            lang === "en"
              ? "4 <em>CyberPress</em> Career Tracks — All 100% Free!"
              : "4 Jalur Karier <em>CyberPress</em> — Semua Terbuka 100% Gratis!"
          }</h2>
          <p>${t(
            "Click any path card to inspect the full clickable syllabus & jump straight into its interactive labs. Not sure where to begin?",
            "Klik kartu jalur mana saja untuk melihat silabus lengkap & langsung lompat ke lab praktiknya. Bingung memilih?"
          )}</p>
          <button type="button" class="btn-outline accent-cobalt" id="btn-career-quiz">
            🧭 ${t("TAKE MINI CAREER TRACK QUIZ", "IKUTI MINI KUIS PILIH KARIER")}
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
              <span class="hub-badge">${escapeHtml(net.difficulty)} · ${net.machines} ${t("MACHINES", "MESIN")}</span>
              <span class="hub-time">~${net.duration_min} ${t("min", "mnt")}</span>
            </div>
            <h3>${escapeHtml(net.title)}</h3>
            <p>${escapeHtml(net.summary)}</p>
            <div class="tag-mini-row">${net.tags.map((tg) => `<span>${escapeHtml(tg)}</span>`).join("")}</div>
            <div class="hub-card-foot">
              <code>${t("Target", "Target")}: ${escapeHtml(net.target_ip)}</code>
              <button type="button" class="btn-primary" data-launch-net="${net.id}">
                ▶ ${t("LAUNCH TOPOLOGY", "JALANKAN TOPOLOGI")}
              </button>
            </div>
          </div>`
      )
      .join("");
    bodyHtml = `
      <div class="hub-intro">
        <h2>${lang === "en" ? "Multi-Machine Network Labs (<em>Networks &amp; Pivoting</em>)" : "Lab Jaringan Multi-Mesin (<em>Networks &amp; Pivoting</em>)"}</h2>
        <p>${t(
          "Each lab injects a live multi-node enterprise topology (DMZ, Active Directory, Zero-Trust Mesh) directly into the Rust WASM engine & 2D packet map!",
          "Setiap lab langsung menyuntikkan topologi korporat multi-node (DMZ, Active Directory, Zero-Trust Mesh) ke otak Rust WASM & peta 2D interaktif!"
        )}</p>
      </div>
      <div class="hub-grid">${cards}</div>`;
  } else if (ui.tab === "ai") {
    bodyHtml = `
      <div class="hub-intro ai-hero-strip">
        <span class="tier-kicker">${t("AI UPSKILLING · 100% FREE (ZERO PAYWALL)", "AI UPSKILLING · 100% GRATIS (TANPA PAYWALL)")}</span>
        <h2>${lang === "en" ? "AI Security &amp; <em>Agentic AI Security</em>" : "Keamanan AI &amp; <em>Agentic AI Security</em>"}</h2>
        <p>${t(
          "Learn AI security fundamentals, Prompt Injection, Agent Hijacking & dissect live sub-agent tool traces with <strong>OrbitCyber AI Agent + Inspector Trace</strong>!",
          "Pelajari fondasi AI, Prompt Injection, Agent Hijacking, & bedah eksekusi sub-agent secara langsung menggunakan <strong>OrbitCyber AI Agent + Inspector Trace</strong>!"
        )}</p>
        <div class="dash-hero-actions">
          <button type="button" class="btn-primary" id="btn-launch-ai-sandbox">
            🤖 ${t("OPEN AI AGENT + INSPECTOR TRACE SANDBOX", "BUKA AI AGENT + INSPECTOR TRACE SANDBOX")}
          </button>
          <button type="button" class="btn-outline" id="btn-open-ai-tabletop">
            ⚖ ${t("AI AGENT GOVERNANCE TABLETOP", "LATIHAN KEBIJAKAN AI AGENT (TABLETOP)")}
          </button>
        </div>
      </div>
      <div class="hub-grid">
        <div class="hub-card">
          <span class="hub-badge">${t("AI MODULE 1 · FREE", "MODUL AI 1 · GRATIS")}</span>
          <h3>Building Blocks of AI &amp; Data Poisoning</h3>
          <p>${t(
            "How LLMs process tokens, training-data attack surfaces & AI model supply-chain risks.",
            "Bagaimana model AI memproses token, permukaan serangan data latih, & ancaman supply chain model."
          )}</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-1">${t("Open AI Sandbox →", "Buka Sandbox AI →")}</button>
        </div>
        <div class="hub-card">
          <span class="hub-badge">${t("AI MODULE 2 · FREE", "MODUL AI 2 · GRATIS")}</span>
          <h3>Prompt Security &amp; Direct/Indirect Injection</h3>
          <p>${t(
            "Test live how hidden instructions attempt to hijack system prompts and how Guardrails block them.",
            "Uji langsung bagaimana instruksi tersembunyi mencoba membajak system prompt dan bagaimana Guardrail menolaknya."
          )}</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-2">${t("Test Prompt Injection →", "Uji Prompt Injection →")}</button>
        </div>
        <div class="hub-card">
          <span class="hub-badge">${t("AI MODULE 3 · FREE", "MODUL AI 3 · GRATIS")}</span>
          <h3>${t("Agentic AI: Sub-Agent Delegation & Inspector", "Agentic AI: Delegasi Sub-Agent & Inspector")}</h3>
          <p>${t(
            "Inspect Orchestrator -> Sub-Agent -> Tool JSON delegation transparently to stop Rogue Agents.",
            "Amati delegasi Orchestrator -> Sub-Agent -> Tool JSON secara transparan di Inspector Trace untuk mencegah Rogue Agent."
          )}</p>
          <button type="button" class="btn-outline accent-cobalt" id="ai-card-3">${t("Open Inspector Trace →", "Buka Inspector Trace →")}</button>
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
            <div class="threat-fix"><strong>${t("Mitigation:", "Mitigasi:")}</strong> ${escapeHtml(rt.mitigation)}</div>
            <div class="hub-card-foot">
              <code>${escapeHtml(rt.terminal_cmd)}</code>
              <button type="button" class="btn-primary" data-run-threat="${escapeAttr(rt.terminal_cmd)}">
                ▶ ${t("TEST IN LAB", "UJI DI LAB")}
              </button>
            </div>
          </div>`
      )
      .join("");
    bodyHtml = `
      <div class="hub-intro">
        <h2>${lang === "en" ? "Recent Threats &amp; Real-World <em>CVE Case Studies</em>" : "Ancaman Terbaru &amp; Studi Kasus <em>CVE Dunia Nyata</em>"}</h2>
        <p>${t(
          "15-minute rapid labs dissecting real-world vulnerabilities (React2Shell, OpenSSH Hardening & AI Agent Shortcut) and their mitigations.",
          "Lab kilat 15 menit yang membedah celah populer (React2Shell, OpenSSH Hardening, & AI Agent Shortcut) beserta cara mitigasinya."
        )}</p>
        <button type="button" class="btn-outline accent-cobalt" id="btn-open-cve-db">
          🔎 ${t("OPEN CYBERSCAN, CYBERDETECT & CVE DB MINI-APP", "BUKA MINI-APP CYBERSCAN, CYBERDETECT & CVE DB")}
        </button>
      </div>
      <div class="hub-grid">${cards}</div>`;
  }

  const modalHtml = activeNode ? renderRoadmapModal(activeNode) : "";

  container.innerHTML = `
    <div class="hub-shell">
      <div class="hub-banner">
        <div>
          <span class="tier-kicker">${t(
            "LEARN CYBER SECURITY · 21 MODULES + 4 CAREER TRACKS + MINI-APPS",
            "LEARN CYBER SECURITY · 21 MODUL + 4 JALUR KARIER + MINI-APPS"
          )}</span>
          <h1>${lang === "en" ? "Learning Roadmap &amp; <em>Career Paths</em>" : "Peta Belajar &amp; <em>Katalog Karier</em>"}</h1>
        </div>
        <div class="hub-subtabs">
          <button type="button" class="ws-tab ${ui.tab === "roadmap" ? "active" : ""}" data-ltab="roadmap">🗺 ${t("4-TRACK ROADMAP", "ROADMAP 4 JALUR")}</button>
          <button type="button" class="ws-tab ${ui.tab === "networks" ? "active" : ""}" data-ltab="networks">🌐 NETWORKS (${hub.networks.length})</button>
          <button type="button" class="ws-tab ${ui.tab === "ai" ? "active" : ""}" data-ltab="ai">🤖 AI UPSKILLING</button>
          <button type="button" class="ws-tab ${ui.tab === "threats" ? "active" : ""}" data-ltab="threats">🚨 ${t("RECENT THREATS", "RECENT THREATS")} (${hub.recent_threats.length})</button>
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

  // Make EVERY syllabus section card inside Roadmap Modal clickable!
  container.querySelectorAll<HTMLButtonElement>("[data-rm-sec-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!activeNode) return;
      const idx = Number(btn.dataset.rmSecIdx ?? "0");
      const secText = (activeNode.sections[idx] ?? "").toLowerCase();
      const linkedMod = activeNode.linked_module_id;
      const linkedPrac = activeNode.linked_practice;
      ui.selectedNodeId = null;

      const modMatch = secText.match(/modul[e]?\s+(\d+)/i);
      if (modMatch) {
        handlers.onOpenModule(`modul-${modMatch[1]}`);
      } else if (secText.includes("soc") || secText.includes("ciso")) {
        handlers.onOpenPractice("soc");
      } else if (secText.includes("hunt") || secText.includes("mitre")) {
        handlers.onOpenPractice("hunting");
      } else if (secText.includes("tabletop") || secText.includes("trade-off")) {
        handlers.onOpenPractice("tabletop");
      } else if (secText.includes("ctf")) {
        handlers.onOpenPractice("challenges");
      } else if (secText.includes("cyberscan") || secText.includes("cyberdetect")) {
        handlers.onOpenOsintMiniApp();
      } else if (secText.includes("inspector") || secText.includes("agent") || secText.includes("prompt") || secText.includes("ai")) {
        handlers.onOpenAiSandbox();
      } else if (secText.includes("phishing")) {
        handlers.onOpenModule("modul-17");
      } else if (secText.includes("http")) {
        handlers.onOpenModule("modul-3");
      } else if (secText.includes("exif") || secText.includes("forensi")) {
        handlers.onOpenModule("modul-18");
      } else if (linkedPrac === "ai-sandbox") {
        handlers.onOpenAiSandbox();
      } else {
        handlers.onOpenModule(linkedMod);
      }
    });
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
      const pick = (btn.dataset.cq as LearnHubUiState["careerQuizPick"]) ?? "analyst";
      ui.careerQuizPick = pick;
      ui.careerQuizAnswer =
        pick === "analyst"
          ? t(
              "Recommended: 🔵 Security Analyst Track (SOC Level 1 -> Threat Hunting -> Forensics)! Start in the SOC Simulator.",
              "Rekomendasi: Jalur 🔵 Security Analyst (SOC Level 1 -> Threat Hunting -> Forensik)! Coba mulai dari SOC Simulator di menu Practice."
            )
          : pick === "pentester"
            ? t(
                "Recommended: 🔴 Penetration Tester Track (Jr Pentester -> OWASP -> CTF Challenges)! Try CyberScan & CTF Arena.",
                "Rekomendasi: Jalur 🔴 Penetration Tester (Jr Pentester -> OWASP -> CTF Challenges)! Coba mini-app CyberScan & Arena Challenges."
              )
            : pick === "engineer"
              ? t(
                  "Recommended: 🟠 Security Engineer Track (Rust/Axum -> DevSecOps -> Tabletop Trade-offs)! Perfect for builders.",
                  "Rekomendasi: Jalur 🟠 Security Engineer (Rust/Axum -> DevSecOps -> Tabletop Trade-off)! Cocok buat kamu yang suka membangun sistem kokoh."
                )
              : t(
                  "Recommended: 🟣 AI & Agentic Security Track! Launch OrbitCyber AI Agent + Inspector Trace Sandbox now.",
                  "Rekomendasi: Jalur 🟣 AI & Agentic Security! Langsung coba OrbitCyber AI Agent + Inspector Trace Sandbox."
                );
      handlers.onUiChange();
    });
  });

  container.querySelector("#cq-launch-rec")?.addEventListener("click", () => {
    if (ui.careerQuizPick === "analyst") handlers.onOpenPractice("soc");
    else if (ui.careerQuizPick === "pentester") handlers.onOpenPractice("challenges");
    else if (ui.careerQuizPick === "engineer") handlers.onOpenModule("modul-12");
    else handlers.onOpenAiSandbox();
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
          <h4>${t("What You Will Master:", "Yang Akan Kamu Kuasai:")}</h4>
          <ul class="rm-outcomes">
            ${node.outcomes.map((o) => `<li>✓ ${escapeHtml(o)}</li>`).join("")}
          </ul>
          <div class="rm-modal-actions">
            <button type="button" class="btn-primary" id="rm-start-module">▶ ${t("START LEARNING MODULE", "MULAI BELAJAR DI MODUL")}</button>
            ${
              node.linked_practice
                ? `<button type="button" class="btn-outline accent-cobalt" id="rm-start-practice">⚡ ${t("LAUNCH PRACTICE SIMULATOR", "LANGSUNG SIMULATOR PRAKTIK")}</button>`
                : ""
            }
          </div>
        </div>
        <div class="rm-modal-right">
          <div class="rm-modal-rhead">
            <span>${t("CLICKABLE SYLLABUS", "SILABUS TERURUT (KLIK BUKA)")}</span>
            <button type="button" class="btn-outline" id="rm-modal-close">${t("CLOSE ✕", "TUTUP ✕")}</button>
          </div>
          <div class="rm-sections">
            ${node.sections
              .map(
                (sec, idx) => `
                  <button type="button" class="rm-sec-item rm-sec-btn" data-rm-sec-idx="${idx}">
                    <div>
                      <span class="rm-sec-num">${t("SECTION", "SEKSI")} ${idx + 1}</span>
                      <strong>${escapeHtml(sec)}</strong>
                    </div>
                    <span class="rm-sec-go">→</span>
                  </button>`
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
