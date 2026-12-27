# SiberPress v4.1 — Open-Source IT, Hardware 3D, Rust & Cybersecurity Academy

[![Live Lab](https://img.shields.io/badge/Live%20App-siberpress--lab.pages.dev-004cff)](https://siberpress-lab.pages.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Rust + WASM](https://img.shields.io/badge/Engine-Rust%20%E2%86%92%20WASM-ff5206)](crates/siberpress-sim)

**SiberPress** is a 100% free, zero-paywall, zero-time-limit interactive learning platform for **IT Fundamentals, 3D Hardware Assembly, Networking, Linux, Git, Python, Rust, WebAssembly, Digital Forensics, Cryptography, SOC Triage, Threat Hunting, Tabletop IR, and Agentic AI Security**.

Its entire simulation brain compiles from pure **Rust** (`#![forbid(unsafe_code)]`) into **WebAssembly (`WASM`)** running locally inside your browser — zero server cost, instant boot, zero external data exfiltration, and full offline-capable interactivity.

> **Bilingual Support (EN / ID):** English is enabled by default. Open **⚙ Settings** in the top navigation bar at any time to switch instantly between **English** and **Bahasa Indonesia** without losing progress.

---

## Live Demo

Launch directly in your browser (no sign-up, no daily timer):
**https://siberpress-lab.pages.dev**

---

## Key Features (v4.1)

1. **21 Structured Modules (Tier 1 to Tier 6 — Beginner to Advanced):**
   - Winding Path visual map, 6-Facet Search Catalog, Bookmarks, 42 Check-Understanding Quizzes, 14 Underscore-Masked Guided Questions, 43 Trackable Flags, Progressive Hints, and 5-Minute **Topic Rewind Recaps**.
2. **Cold Boot 3D Hardware & Forensics Lab (`Three.js` + Rust Rules Engine):**
   - 4 interactive 3D scenarios: **PC Desktop (7 Core Parts + 3 Realistic Decoys)**, **Office Network**, **4U Data Center Server Rack**, and **Digital Forensics Write-Blocker Station**.
   - Multi-mesh procedural 3D hardware sculptures, smooth zoom-on-inspect camera, clickable 3D Manila Case File & Mentor Help Tablet, front-mounted red rocker Power Switch, Web Audio SFX + Volume Control, and 1-click Reset 3D.
3. **Multi-Tab Interactive `View Sites` with CLI-Bridge Mirror:**
   - **How DNS Works** (`A/AAAA/CNAME/MX/TXT` hop visualizer + `nslookup`/`dig` mirror).
   - **How HTTP Works & Security Headers** (Mini-Browser `GET/POST`, `Cookie` manipulation, raw request/response + `curl` mirror).
   - **LAN Topologies, Hotel Wi-Fi (MAC Spoofing) & Network Ping** (cut a live cable on Star/Bus/Ring!).
   - **Digital Forensics Lab** (`pdfinfo`, `exiftool`, SHA-256 chain of custody, GPS pin).
   - **Phishing Email Inspector** with clickable numbered callouts `(1)` `(2)` `(3)`.
   - **Visual Cryptography & Mini Code Runner** (Caesar/Base64/SHA-256/XOR + sandboxed Python/Rust `Run Code`).
4. **Practice Arena & Career Roadmap:**
   - **4 Career Tracks** (Security Analyst, Penetration Tester, Security Engineer, AI & Agentic Security) with interactive syllabus modal & career quiz.
   - **SOC Simulator** (5-alert SIEM triage + IP Hunter + Playbooks) & **CISO 7-Incident Game**.
   - **Threat Hunting** (3-Stage MITRE ATT&CK Timeline Builder), **Tabletop Crisis Exercises**, **CTF Challenges**, **Multi-Machine Network Labs**, **SiberScan / SiberDetect / CVE Lookup**, and **OrbitSiber AI Agent + Inspector Trace**.
5. **Echo 3-Column Offline AI Mentor:**
   - Dockable 3rd column inside the Learn Room with 3 personas (*Friendly Mentor*, *Senior SOC Analyst*, *Rust Systems Architect*) that guide step-by-step without spoiling flags.
6. **Profile, Hexagonal Skill Radar & Settings:**
   - 16-week activity heatmap, 7-day Streak & Freeze tracker, SVG Hexagonal Skill Matrix Radar, Badges, downloadable PNG Certificate, JSON Export/Import, Paper Light / Obsidian Dark themes, and instant EN/ID language switching.

---

## Architecture

```text
siberpress/
├── crates/
│   ├── siberpress-sim/    # Pure Rust simulation engine (Virtual FS, Shell, Network,
│   │                      # 21 Modules, 3D Hardware Rules, 6 View Sites, Echo, SOC/AI)
│   └── siberpress-wasm/   # wasm-bindgen bridge compiling siberpress-sim -> WebAssembly
└── web/                   # Editorial UI (Vite + TypeScript + xterm.js + Three.js + SVG)
```

---

## Local Development

```bash
# 1. Run Rust checks & unit tests
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test -p siberpress-sim

# 2. Build Rust -> WebAssembly package
wasm-pack build crates/siberpress-wasm --target web --release --out-dir ../../web/src/wasm-pkg

# 3. Run the web frontend
cd web
npm install
npm run dev
```

---

## Ethics & Legal Notice

All cybersecurity exercises, scanners, phishing samples, and payloads in SiberPress execute **100% inside an isolated local browser sandbox** for legal, educational practice only.

## License

Released under the [MIT License](LICENSE) — Copyright (c) 2026 Wwerss.
