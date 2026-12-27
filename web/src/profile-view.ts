import { computeStreakDays, toLocalIsoDate } from "./dashboard-view";
import { getRankTitle } from "./skill-tree";
import type { UiStateSnapshot } from "./types";

export interface ProfileHandlers {
  onRename: (name: string) => void;
  onResetAllProgress: () => void;
  onBackToDashboard: () => void;
}

export function renderProfileView(
  container: HTMLElement,
  state: UiStateSnapshot,
  handlers: ProfileHandlers
): void {
  const solvedFlags = new Set(state.progress.solved_flags);
  const solvedQuizzes = new Set(state.progress.solved_quizzes);
  const totalFlags = state.modules.reduce((acc, m) => acc + m.flags.length, 0);
  const pct = totalFlags > 0 ? Math.round((solvedFlags.size / totalFlags) * 100) : 0;
  const streak = computeStreakDays(state.progress.activity_dates);
  const rank = getRankTitle(state.progress.xp);

  const hwDone = ["flag-3d-pc", "flag-3d-net", "flag-3d-rack", "flag-3d-forensics"].some((id) =>
    solvedFlags.has(id)
  );
  const checklist = [
    { label: "Atur nama pembelajar untuk sertifikat", done: state.progress.learner_name.trim().length > 0 },
    { label: "Jawab minimal 1 Kuis Cek Paham dengan benar", done: solvedQuizzes.size >= 1 },
    { label: "Buka Flag pertama di Terminal Rust WASM", done: solvedFlags.size >= 1 },
    { label: "Rakit & Boot minimal 1 Lab 3D Cold Boot", done: hwDone }
  ];
  const readyPct = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  // 16-week (112 days) GitHub/TryHackMe activity heatmap
  const cells: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 111);
  for (let i = 0; i < 112; i++) {
    const iso = toLocalIsoDate(d);
    const cnt = state.progress.activity_dates[iso] ?? 0;
    const lvl = cnt === 0 ? 0 : cnt < 2 ? 1 : cnt < 5 ? 2 : 3;
    cells.push(`<span class="hm-cell lvl-${lvl}" title="${iso}: ${cnt} aksi belajar"></span>`);
    d.setDate(d.getDate() + 1);
  }

  // Skill Matrix per Tier 1..6
  const tierMatrixHtml = [1, 2, 3, 4, 5, 6]
    .map((t) => {
      const mods = state.modules.filter((m) => m.tier_num === t);
      const tFlags = mods.reduce((a, m) => a + m.flags.length, 0);
      const tDone = mods.reduce(
        (a, m) => a + m.flags.filter((f) => solvedFlags.has(f.id)).length,
        0
      );
      const tPct = tFlags > 0 ? Math.round((tDone / tFlags) * 100) : 0;
      const name = mods[0]?.tier ?? `Tingkat ${t}`;
      return `
        <div class="skill-row">
          <div class="skill-row-top">
            <span>${escapeHtml(name)}</span>
            <strong>${tPct}% (${tDone}/${tFlags} Flag)</strong>
          </div>
          <div class="wm-track"><div class="wm-fill ${tPct === 100 ? "done" : ""}" style="width:${tPct}%"></div></div>
        </div>`;
    })
    .join("");

  const badgesHtml = state.badges
    .map(
      (b) => `
        <div class="badge-card ${b.unlocked ? "unlocked" : "locked"}">
          <div class="badge-icon">${b.icon}</div>
          <div>
            <strong>${escapeHtml(b.title)}</strong>
            <small>${escapeHtml(b.description)}</small>
          </div>
        </div>`
    )
    .join("");

  const todayDisplay = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  container.innerHTML = `
    <div class="profile-shell">
      <div class="profile-header">
        <div>
          <span class="tier-kicker">PROFIL PEMBELAJAR &amp; SERTIFIKAT KELULUSAN</span>
          <h1>${escapeHtml(state.progress.learner_name)} — <em>${escapeHtml(rank)}</em></h1>
          <p class="article-subtitle">🔥 Streak ${streak} hari · ${state.progress.xp} XP · ${solvedFlags.size}/${totalFlags} Flag · ${solvedQuizzes.size}/42 Kuis</p>
        </div>
        <div class="profile-name-box">
          <input type="text" id="prof-name-input" value="${escapeAttr(state.progress.learner_name)}" placeholder="Nama di sertifikat" maxlength="40" />
          <button type="button" class="btn-primary" id="prof-save-name">SIMPAN NAMA</button>
          <button type="button" class="btn-outline" id="prof-back">← DASHBOARD</button>
        </div>
      </div>

      <div class="profile-grid">
        <section class="side-card">
          <div class="side-card-head">
            <span>KESIAPAN PROFIL</span>
            <strong>${readyPct}% SIAP</strong>
          </div>
          <div class="checklist-stack">
            ${checklist
              .map(
                (c) => `<div class="check-row ${c.done ? "done" : ""}">
                  <span>${c.done ? "✓" : "○"}</span>
                  <span>${escapeHtml(c.label)}</span>
                </div>`
              )
              .join("")}
          </div>
        </section>

        <section class="side-card">
          <div class="side-card-head">
            <span>HEATMAP AKTIVITAS (16 MINGGU)</span>
            <span>AUTO-SAVE LOKAL</span>
          </div>
          <div class="hm-full-grid">${cells.join("")}</div>
          <div class="hm-legend">
            <span>Sepi</span>
            <span class="hm-cell lvl-0"></span>
            <span class="hm-cell lvl-1"></span>
            <span class="hm-cell lvl-2"></span>
            <span class="hm-cell lvl-3"></span>
            <span>Aktif</span>
          </div>
        </section>
      </div>

      <section class="side-card">
        <div class="side-card-head">
          <span>KOLEKSI BADGES (${state.badges.filter((b) => b.unlocked).length}/${state.badges.length})</span>
          <span>BUKA DENGAN MENYELESAIKAN MODUL &amp; LAB 3D</span>
        </div>
        <div class="badges-grid">${badgesHtml}</div>
      </section>

      <section class="side-card">
        <div class="side-card-head">
          <span>SKILL MATRIX 6 TINGKAT</span>
          <span>KURIKULUM MODUL 0 — MODUL 20</span>
        </div>
        <div class="skill-matrix">${tierMatrixHtml}</div>
      </section>

      <section class="cert-card">
        <div class="cert-border">
          <div class="cert-kicker">SIBERPRESS EDITORIAL ACADEMY · RUST WASM EDITION</div>
          <h2 class="cert-title">Sertifikat <em>Penyelesaian</em></h2>
          <p class="cert-sub">Diberikan sebagai bukti dedikasi belajar mandiri IT, Hardware 3D, Jaringan, Linux, Rust, &amp; Cybersecurity kepada:</p>
          <div class="cert-name">${escapeHtml(state.progress.learner_name)}</div>
          <div class="cert-meta">
            Peringkat: <strong>${escapeHtml(rank)}</strong> · Progres: <strong>${pct}%</strong> (${solvedFlags.size}/${totalFlags} Flag · ${state.progress.xp} XP) · Tanggal: ${escapeHtml(todayDisplay)}
          </div>
          <div class="cert-actions">
            <button type="button" class="btn-primary" id="btn-download-cert">UNDUH SERTIFIKAT (PNG)</button>
            <button type="button" class="btn-outline danger" id="btn-wipe-progress">RESET SELURUH XP &amp; PROGRES</button>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector("#prof-save-name")?.addEventListener("click", () => {
    const input = container.querySelector("#prof-name-input") as HTMLInputElement;
    if (input.value.trim()) handlers.onRename(input.value.trim());
  });
  container.querySelector("#prof-back")?.addEventListener("click", handlers.onBackToDashboard);

  container.querySelector("#btn-download-cert")?.addEventListener("click", () => {
    downloadCertificatePng(state.progress.learner_name, rank, pct, state.progress.xp, solvedFlags.size, totalFlags, todayDisplay);
  });

  container.querySelector("#btn-wipe-progress")?.addEventListener("click", () => {
    if (window.confirm("Yakin ingin mereset seluruh XP, Flag, Kuis, & Streak kembali ke 0?")) {
      handlers.onResetAllProgress();
    }
  });
}

function downloadCertificatePng(
  name: string,
  rank: string,
  pct: number,
  xp: number,
  solved: number,
  total: number,
  dateStr: string
): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#f6f4ea";
  ctx.fillRect(0, 0, 1200, 760);

  ctx.strokeStyle = "#121118";
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, 1136, 696);
  ctx.strokeStyle = "#004cff";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 1104, 664);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5206";
  ctx.font = "600 18px monospace";
  ctx.fillText("SIBERPRESS EDITORIAL ACADEMY · 21 MODUL · RUST WASM", 600, 130);

  ctx.fillStyle = "#121118";
  ctx.font = "700 62px Georgia, serif";
  ctx.fillText("Sertifikat Penyelesaian", 600, 220);

  ctx.fillStyle = "#4a4842";
  ctx.font = "22px Georgia, serif";
  ctx.fillText("Diberikan kepada pembelajar mandiri IT, Hardware 3D, Jaringan, Rust & Cybersecurity:", 600, 290);

  ctx.fillStyle = "#dd2c1e";
  ctx.font = "italic 700 68px Georgia, serif";
  ctx.fillText(name, 600, 395);

  ctx.strokeStyle = "rgba(18,17,24,0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 425);
  ctx.lineTo(880, 425);
  ctx.stroke();

  ctx.fillStyle = "#121118";
  ctx.font = "600 22px monospace";
  ctx.fillText(`PERINGKAT: ${rank.toUpperCase()}`, 600, 485);

  ctx.fillStyle = "#4a4842";
  ctx.font = "19px monospace";
  ctx.fillText(`PROGRES: ${pct}% (${solved}/${total} FLAG · ${xp} XP) · ${dateStr}`, 600, 535);

  ctx.fillStyle = "#0d5921";
  ctx.font = "600 16px monospace";
  ctx.fillText("VERIFIED LOCALLY BY SIBERPRESS RUST WASM ENGINE v2.0", 600, 650);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `sertifikat-siberpress-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  a.click();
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
