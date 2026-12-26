# SiberPress (MVP v0.1)

**Platform Belajar IT, Hardware, Jaringan, Linux, Rust & Cybersecurity — Gratis Tanpa Limit, Berbasis Rust → WebAssembly (`WASM`) dengan Gaya Editorial Tenang.**

> **Legal & Etika:** Seluruh praktik jaringan, pemindaian port, dan konfigurasi firewall di SiberPress berjalan **100% secara lokal & terisolasi di dalam simulator Rust WebAssembly di browser** (tidak mengirim paket ke server nyata pihak ketiga).

---

## Arsitektur MVP v0.1

```mermaid
flowchart LR
    Browser["Editorial Split-View UI (TypeScript + xterm.js + 2D Packet Visualizer + Hardware Lab)"]
    Wasm["siberpress-wasm (wasm-bindgen ES Module)"]
    Sim["siberpress-sim (Pure Rust, 0 unsafe)"]
    FS["Virtual Linux FS"]
    Net["Simulated TCP/UDP Network & Firewall"]
    HW["3D/Slot Hardware Assembly Validator"]
    Curr["Curriculum Engine (Modul 0, 1, 2 + Red/Blue Flags)"]

    Browser <-->|"Zero-server local calls"| Wasm
    Wasm --> Sim
    Sim --> FS & Net & HW & Curr
```

## Fitur MVP v0.1
- **Otak Simulasi 100% Rust → WASM (`crates/siberpress-sim` + `crates/siberpress-wasm`):**
  - Virtual Linux Shell (`help`, `ls`, `cd`, `pwd`, `cat`, `ping`, `nslookup`, `scan`, `nc`, `curl`, `ss`, `ufw`, `hint`, `submit`, `reset`)
  - **Simulated Virtual Network** dengan paket **TCP/UDP**, port (`22`, `53`, `80`, `443`, `2220`, `23`), dan aturan Firewall (*Allow / Block / Log*)
  - **Hardware Assembly Rule Validator** (validasi perakitan CPU/RAM/SSD & topologi Router/Switch)
- **Tampilan Editorial Split View (`web/`):**
  - Terinspirasi estetika editorial *warm archival paper* (`#f6f4ea`) × panel lab obsidian (`#0f0d0a`) dengan tipografi `Newsreader` (*Roman + Italic*) dan `IBM Plex Mono` / `Roboto Mono`
  - **Animasi Paket Jaringan 2D Real-Time** (Hijau = lolos, Merah = diblokir firewall, Kuning = tercatat log IDS) + drag-and-drop node
  - **Terminal Interaktif `xterm.js`** dengan riwayat perintah & `Tab` autocomplete
  - **3 Modul Interaktif Awal:** Modul 0 (Komputer, Memori & Hardware Slot Lab), Modul 1 (Review DNS, IP & Shared IP), Modul 2 (Port, TCP/UDP & Firewall — **Red Team + Blue Team**)
  - Kuis cek paham otomatis, *Progressive Hints* bertingkat, Gamifikasi XP, Reset Lab 1-Klik, Dark/Light Mode, & Ekspor/Impor Progres JSON

## Cloud Build & Verifikasi (GitHub Actions)
Seluruh pengecekan (`rustfmt`, `clippy -D warnings`, `cargo test`, `wasm-pack build --target web`, dan `vite build`) berjalan otomatis di GitHub Actions dan menghasilkan bundel statis `siberpress-web-dist` yang siap di-deploy ke **Cloudflare Pages** (langsung dari repo Private ini).

## Peta Jalan Kurikulum (Modul 0 – 20)
- **v0.1 (Saat ini):** Rust WASM Virtual Shell + Simulated Network + 2D Packet Visualizer + Hardware Validator + Modul 0–2
- **v0.3:** Lab 3D Interaktif (`Three.js` + model low-poly `.glb` PC, Router, Server Rack) & Modul 3–11
- **v0.5:** Backend Rust (`Axum` + `sqlx` SQLite/PostgreSQL + Argon2 Auth + Dynamic Flag)
- **v1.0:** Custom Lab Builder, Local Lab Runner (CLI Rust), Hardened Docker/Firecracker concepts & Modul 16–20
