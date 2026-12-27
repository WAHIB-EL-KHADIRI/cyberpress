//! Cold Boot v4.0 data-driven 3D hardware, network, server-rack, and disk-forensics engine.
//! Supports 7 genuine desktop components + 3 realistic decoys (matching Cold Boot forensics depth),
//! diegetic Case File briefings, Intercom mentor dialogue, and physical Power-On monitor boot.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareSlot {
    pub id: String,
    pub label: String,
    pub expected_part: String,
    pub hint: String,
    pub installed_part: Option<String>,
    pub pos: [f32; 3],
    pub size: [f32; 3],
    pub accent_hex: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwarePart {
    pub id: String,
    pub label: String,
    pub category: String,
    pub analogy: String,
    pub function_desc: String,
    pub position_desc: String,
    pub color_hex: String,
    pub is_decoy: bool,
    pub decoy_reason: Option<String>,
    pub desk_pos: [f32; 3],
    pub desk_size: [f32; 3],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareScenario {
    pub id: String,
    pub case_id: String,
    pub title: String,
    pub subtitle: String,
    pub briefing: String,
    pub intercom_start: String,
    pub intercom_complete: String,
    pub monitor_boot_lines: Vec<String>,
    pub theme: String,
    pub flag: String,
    pub powered_on: bool,
    pub slots: Vec<HardwareSlot>,
    pub parts: Vec<HardwarePart>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SlotValidationResult {
    pub ok: bool,
    pub message: String,
    pub intercom: String,
    pub ready_for_power: bool,
    pub powered_on: bool,
    pub unlocked_flag: Option<String>,
}

#[derive(Debug, Clone)]
pub struct HardwareLabEngine {
    scenarios: Vec<HardwareScenario>,
}

impl Default for HardwareLabEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl HardwareLabEngine {
    pub fn new() -> Self {
        let pc_desktop = HardwareScenario {
            id: "pc-desktop".into(),
            case_id: "CB-0047".into(),
            title: "Cold Boot: Rakit PC Desktop (7 Komponen + 3 Decoy)".into(),
            subtitle: "Kenali bentuk fisik 3D tiap komponen di meja, hindari 3 jebakan laptop/USB, pasang 7 komponen inti, lalu nyalakan saklar POWER!".into(),
            briefing: "Tim forensik menemukan sebuah workstation yang sengaja dibongkar sebelum penyitaan. Di atas meja terdapat 10 komponen 3D: 7 komponen desktop asli (CPU, RAM, NVMe SSD, HDD 3.5\", GPU Dual-Fan, PSU 650W, & Network Adapter/I/O) serta 3 komponen jebakan/decoy (Charger Laptop, USB Wi-Fi Dongle, & GPU Laptop). Periksa Case File, pasang hanya 7 komponen inti ke slot motherboard/casing, lalu tekan saklar POWER merah untuk booting layar monitor dan memulihkan Evidence Flag!".into(),
            intercom_start: "Mentor via Interkom: Selamat datang di Lab Cold Boot v4.0! Klik komponen 3D di meja kiri untuk zoom inspeksi, buka Map Case File bila ragu, hindari 3 decoy laptop/USB, lalu pasang 7 komponen desktop ke casing!".into(),
            intercom_complete: "Mentor via Interkom: MANTAP! Semua 7 komponen desktop terpasang presisi dan monitor menyala! Evidence Flag sudah tercatat otomatis.".into(),
            monitor_boot_lines: vec![
                "FORENSIC RECOVERY SYSTEM v4.0 — POST OK".into(),
                "CPU: Ryzen 7 8C/16T | RAM: 16GB DDR5 | GPU: Dual-Fan".into(),
                "DISKS: NVMe0n1 (OS) + SATA0 (2TB Evidence) | NIC: UP".into(),
                "EVIDENCE RECOVERED: FLAG{HARDWARE_PC_RYZEN_MENYALA}".into(),
            ],
            theme: "pc".into(),
            flag: "FLAG{HARDWARE_PC_RYZEN_MENYALA}".into(),
            powered_on: false,
            slots: vec![
                HardwareSlot {
                    id: "slot-cpu".into(),
                    label: "Socket AM5 (CPU)".into(),
                    expected_part: "cpu-ryzen".into(),
                    hint: "Soket persegi krem di tengah atas motherboard untuk prosesor.".into(),
                    installed_part: None,
                    pos: [0.68, 0.24, -0.24],
                    size: [0.42, 0.12, 0.42],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-ram".into(),
                    label: "Slot DIMM DDR5 (RAM)".into(),
                    expected_part: "ram-ddr5".into(),
                    hint: "Deretan slot panjang sejajar di sisi kanan soket CPU.".into(),
                    installed_part: None,
                    pos: [1.18, 0.28, -0.24],
                    size: [0.22, 0.26, 0.6],
                    accent_hex: "#22c55e".into(),
                },
                HardwareSlot {
                    id: "slot-nvme".into(),
                    label: "Slot M.2 NVMe (SSD OS)".into(),
                    expected_part: "ssd-nvme".into(),
                    hint: "Slot tipis datar horizontal tepat di bawah soket CPU.".into(),
                    installed_part: None,
                    pos: [0.76, 0.22, 0.16],
                    size: [0.54, 0.08, 0.16],
                    accent_hex: "#38bdf8".into(),
                },
                HardwareSlot {
                    id: "slot-gpu".into(),
                    label: "Slot PCIe x16 (GPU 3D)".into(),
                    expected_part: "gpu-rtx".into(),
                    hint: "Slot ekspansi utama yang panjang di bagian bawah motherboard.".into(),
                    installed_part: None,
                    pos: [0.84, 0.34, 0.46],
                    size: [0.98, 0.24, 0.32],
                    accent_hex: "#ff5206".into(),
                },
                HardwareSlot {
                    id: "slot-nic".into(),
                    label: "Slot PCIe & Rear I/O (NIC)".into(),
                    expected_part: "nic-wifi".into(),
                    hint: "Slot ekspansi belakang kiri casing dekat lubang konektor belakang.".into(),
                    installed_part: None,
                    pos: [0.06, 0.3, -0.22],
                    size: [0.36, 0.24, 0.44],
                    accent_hex: "#a855f7".into(),
                },
                HardwareSlot {
                    id: "slot-psu".into(),
                    label: "Bay PSU 650W (Power)".into(),
                    expected_part: "psu-650w".into(),
                    hint: "Kompartemen daya pojok kiri bawah casing dengan kisi ventilasi.".into(),
                    installed_part: None,
                    pos: [0.08, 0.32, 0.58],
                    size: [0.5, 0.34, 0.46],
                    accent_hex: "#dd2c1e".into(),
                },
                HardwareSlot {
                    id: "slot-hdd".into(),
                    label: "Bay Drive 3.5\" (HDD 2TB)".into(),
                    expected_part: "hdd-2tb".into(),
                    hint: "Rak drive penyimpanan besar di pojok kanan depan casing.".into(),
                    installed_part: None,
                    pos: [1.46, 0.26, 0.66],
                    size: [0.34, 0.18, 0.48],
                    accent_hex: "#eab308".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "cpu-ryzen".into(),
                    label: "CPU Ryzen 7 8C/16T".into(),
                    category: "Prosesor".into(),
                    analogy: "Otak koki utama — PCB hijau datar dengan tutup logam perak IHS.".into(),
                    function_desc: "Mengeksekusi instruksi aritmatika, logika, dan proses OS.".into(),
                    position_desc: "Tengah atas motherboard pada Socket AM5.".into(),
                    color_hex: "#cbd5e1".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-0.62, 0.13, 0.68],
                    desk_size: [0.32, 0.06, 0.32],
                },
                HardwarePart {
                    id: "ram-ddr5".into(),
                    label: "RAM 16GB DDR5".into(),
                    category: "Memori Cepat".into(),
                    analogy: "Meja dapur cepat — bilah PCB hijau berderet 8 chip hitam & pin emas.".into(),
                    function_desc: "Menyimpan data program aktif dengan akses nanodetik (volatile).".into(),
                    position_desc: "Slot DIMM memanjang di sisi kanan soket CPU.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.18, 0.14, 0.08],
                    desk_size: [0.54, 0.1, 0.14],
                },
                HardwarePart {
                    id: "ssd-nvme".into(),
                    label: "NVMe SSD 512GB (M.2)".into(),
                    category: "Storage OS".into(),
                    analogy: "Stik penyimpanan super kilat biru-putih berpin emas M.2.".into(),
                    function_desc: "Menyimpan sistem operasi & aplikasi dengan kecepatan PCIe.".into(),
                    position_desc: "Slot M.2 datar tepat di bawah soket CPU.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.72, 0.12, 0.24],
                    desk_size: [0.42, 0.04, 0.12],
                },
                HardwarePart {
                    id: "hdd-2tb".into(),
                    label: "Hard Disk Drive 3.5\" 2TB".into(),
                    category: "Storage Arsip".into(),
                    analogy: "Drive logam 3.5\" abu-abu gelap berlabel perak & garis merah.".into(),
                    function_desc: "Menyimpan arsip bukti log & backup berkapasitas besar.".into(),
                    position_desc: "Bay Drive 3.5\" di pojok kanan depan dalam casing.".into(),
                    color_hex: "#475569".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-2.22, 0.15, 0.36],
                    desk_size: [0.34, 0.12, 0.46],
                },
                HardwarePart {
                    id: "gpu-rtx".into(),
                    label: "GPU Dual-Fan 3D".into(),
                    category: "Grafis".into(),
                    analogy: "Kartu grafis oranye mencolok dengan 2 kipas bundar hitam & bracket PCIe.".into(),
                    function_desc: "Memproses output display monitor & akselerasi grafis 3D.".into(),
                    position_desc: "Slot PCIe x16 panjang di bagian bawah motherboard.".into(),
                    color_hex: "#ea580c".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.18, 0.18, 0.62],
                    desk_size: [0.76, 0.16, 0.32],
                },
                HardwarePart {
                    id: "psu-650w".into(),
                    label: "PSU 650W 80+ Gold".into(),
                    category: "Daya Utama".into(),
                    analogy: "Kotak metalik abu-abu berkipas atas & soket AC di samping.".into(),
                    function_desc: "Mengubah arus AC stopkontak menjadi DC 12V/5V/3.3V stabil.".into(),
                    position_desc: "Kompartemen PSU pojok kiri bawah casing.".into(),
                    color_hex: "#94a3b8".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.86, 0.22, -0.18],
                    desk_size: [0.42, 0.28, 0.4],
                },
                HardwarePart {
                    id: "nic-wifi".into(),
                    label: "Network Adapter PCIe + I/O".into(),
                    category: "Konektivitas".into(),
                    analogy: "Kartu jaringan hijau ber-2 antena miring & port USB/Ethernet belakang.".into(),
                    function_desc: "Menghubungkan workstation ke jaringan LAN/Wi-Fi & port I/O belakang.".into(),
                    position_desc: "Slot PCIe & celah I/O belakang di sisi kiri casing.".into(),
                    color_hex: "#15803d".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-2.26, 0.18, -0.22],
                    desk_size: [0.28, 0.18, 0.34],
                },
                HardwarePart {
                    id: "decoy-charger".into(),
                    label: "Adaptor Charger Laptop AC".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Bata adaptor hitam berkabel melingkar — khusus laptop, bukan PSU desktop!".into(),
                    function_desc: "Adaptor daya eksternal 65W/120W untuk colokan laptop.".into(),
                    position_desc: "TIDAK PERLU DIPASANG (komponen eksternal laptop!).".into(),
                    color_hex: "#1e293b".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Bata adaptor hitam berkabel ini adalah charger laptop eksternal, bukan PSU internal PC Desktop!"
                            .into(),
                    ),
                    desk_pos: [-0.72, 0.16, 0.24],
                    desk_size: [0.36, 0.14, 0.2],
                },
                HardwarePart {
                    id: "decoy-dongle".into(),
                    label: "USB Wi-Fi Dongle Mini".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Colokan USB mini merah-perak berantena kecil — bukan kartu PCIe internal!".into(),
                    function_desc: "Dongle Wi-Fi USB eksternal yang dicolok dari luar casing.".into(),
                    position_desc: "TIDAK PERLU DIPASANG (pakai Network Adapter PCIe internal!).".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! USB Wi-Fi Dongle ini perangkat eksternal — untuk slot internal casing, gunakan Network Adapter PCIe ber-2 antena!"
                            .into(),
                    ),
                    desk_pos: [-1.66, 0.14, 0.62],
                    desk_size: [0.18, 0.08, 0.1],
                },
                HardwarePart {
                    id: "decoy-laptop-gpu".into(),
                    label: "GPU Laptop MXM (Kabel Pigtail)".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "PCB hijau tipis berkipas tunggal & kabel merah-hitam — khusus laptop!".into(),
                    function_desc: "Modul grafis laptop mini yang tidak cocok di slot PCIe x16 desktop.".into(),
                    position_desc: "TIDAK PERLU DIPASANG (pakai GPU Dual-Fan oranye desktop!).".into(),
                    color_hex: "#166534".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! PCB hijau tipis berkipas kecil ini adalah GPU Laptop MXM, bukan GPU Desktop PCIe x16!"
                            .into(),
                    ),
                    desk_pos: [-1.42, 0.13, -0.22],
                    desk_size: [0.38, 0.06, 0.24],
                },
            ],
        };

        let office_network = HardwareScenario {
            id: "office-network".into(),
            case_id: "NET-0102".into(),
            title: "Lab Jaringan Kantor (Fiber ISP -> Firewall -> Switch)".into(),
            subtitle: "Susun rantai perangkat jaringan kantor yang aman, hindari Hub jadul, lalu aktifkan Link!".into(),
            briefing: "Kantor baru mengalami gangguan total karena perangkat jaringan di ruang server belum tersusun urut. Susun jalur paket dari luar ke dalam (Modem Fiber -> Core Router -> Firewall UFW -> Managed Switch) dan hindari perangkat decoy yang tidak aman!".into(),
            intercom_start: "Mentor via Interkom: Ingat urutan aman jaringan: Internet masuk Modem -> Router -> Firewall -> baru masuk Switch LAN internal!".into(),
            intercom_complete: "Mentor via Interkom: Link Gigabit menyala hijau di semua port! Trafik kantor sekarang terlindungi Firewall UFW.".into(),
            monitor_boot_lines: vec![
                "NET-OS LINK DIAGNOSTIC — ALL LINKS UP (1000Mbps)".into(),
                "WAN: 203.0.113.10 -> NAT: 10.10.2.1 -> UFW: ACTIVE".into(),
                "VLAN 10 OFFICE: 24 PORTS PROTECTED".into(),
                "FLAG UNLOCKED: FLAG{JARINGAN_KANTOR_TERHUBUNG}".into(),
            ],
            theme: "network".into(),
            flag: "FLAG{JARINGAN_KANTOR_TERHUBUNG}".into(),
            powered_on: false,
            slots: vec![
                HardwareSlot {
                    id: "slot-modem".into(),
                    label: "Bay 1: Modem ONT Fiber ISP".into(),
                    expected_part: "modem-isp".into(),
                    hint: "Titik paling kiri tempat kabel fiber optik dari ISP masuk.".into(),
                    installed_part: None,
                    pos: [-0.25, 0.24, -0.35],
                    size: [0.56, 0.24, 0.48],
                    accent_hex: "#38bdf8".into(),
                },
                HardwareSlot {
                    id: "slot-router".into(),
                    label: "Bay 2: Core Router NAT".into(),
                    expected_part: "router-core".into(),
                    hint: "Tepat setelah Modem untuk routing IP & gateway NAT.".into(),
                    installed_part: None,
                    pos: [0.45, 0.24, -0.35],
                    size: [0.6, 0.26, 0.5],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-fw".into(),
                    label: "Bay 3: Hardware Firewall UFW".into(),
                    expected_part: "firewall-box".into(),
                    hint: "Gerbang penyaring port TCP/UDP sebelum masuk jaringan lokal.".into(),
                    installed_part: None,
                    pos: [0.45, 0.24, 0.35],
                    size: [0.6, 0.26, 0.5],
                    accent_hex: "#ff5206".into(),
                },
                HardwareSlot {
                    id: "slot-switch".into(),
                    label: "Bay 4: Managed Switch 24-Port".into(),
                    expected_part: "switch-24p".into(),
                    hint: "Pembagi kabel LAN Cat6 & pemisah VLAN ke PC kantor.".into(),
                    installed_part: None,
                    pos: [1.18, 0.24, 0.35],
                    size: [0.68, 0.24, 0.5],
                    accent_hex: "#22c55e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "modem-isp".into(),
                    label: "Modem ONT Fiber".into(),
                    category: "WAN Entry".into(),
                    analogy: "Penerjemah sinyal cahaya fiber dari ISP ke kabel Ethernet.".into(),
                    function_desc: "Mengonversi sinyal optik PON menjadi Ethernet RJ45.".into(),
                    position_desc: "Bay 1 (paling hulu dari ISP).".into(),
                    color_hex: "#0284c7".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.55, 0.2, -0.42],
                    desk_size: [0.48, 0.2, 0.4],
                },
                HardwarePart {
                    id: "router-core".into(),
                    label: "Core Router Dual-WAN".into(),
                    category: "Layer 3".into(),
                    analogy: "Polisi lalu lintas alamat IP & NAT ber-4 antena eksternal.".into(),
                    function_desc: "Mengatur rute paket antar WAN dan LAN (Gateway).".into(),
                    position_desc: "Bay 2 tepat setelah Modem ISP.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.55, 0.2, 0.1],
                    desk_size: [0.52, 0.22, 0.42],
                },
                HardwarePart {
                    id: "firewall-box".into(),
                    label: "Firewall Appliance".into(),
                    category: "Keamanan".into(),
                    analogy: "Satpam pemeriksa nomor port & pencegah serangan masuk.".into(),
                    function_desc: "Menyaring paket TCP/UDP sesuai aturan ALLOW/DENY.".into(),
                    position_desc: "Bay 3 di antara Router dan Switch LAN.".into(),
                    color_hex: "#ea580c".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.55, 0.2, 0.62],
                    desk_size: [0.52, 0.22, 0.42],
                },
                HardwarePart {
                    id: "switch-24p".into(),
                    label: "Managed Switch 24P".into(),
                    category: "Layer 2 LAN".into(),
                    analogy: "Terminal colokan cerdas 24-port RJ45 dengan pemisah VLAN.".into(),
                    function_desc: "Meneruskan frame Ethernet berdasarkan MAC Address & VLAN.".into(),
                    position_desc: "Bay 4 untuk distribusi ke seluruh workstation LAN.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-0.9, 0.2, 0.42],
                    desk_size: [0.56, 0.2, 0.42],
                },
                HardwarePart {
                    id: "decoy-hub".into(),
                    label: "Hub 10Mbps Jadul (Broadcast)".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Toa pengeras suara: membocorkan semua paket ke setiap kabel (rentan sadap!).".into(),
                    function_desc: "Mengirim ulang paket ke SEMUA port tanpa isolasi VLAN.".into(),
                    position_desc: "JANGAN DIPASANG — ganti dengan Managed Switch!".into(),
                    color_hex: "#7c3aed".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Hub jadul menyiarkan paket ke semua port sehingga mudah disadap (sniffing). Pakai Managed Switch!"
                            .into(),
                    ),
                    desk_pos: [-0.9, 0.2, -0.22],
                    desk_size: [0.48, 0.18, 0.38],
                },
            ],
        };

        let server_rack = HardwareScenario {
            id: "server-rack".into(),
            case_id: "DC-0404".into(),
            title: "Server Rack Data Center 4U (Rust + Axum)".into(),
            subtitle: "Susun 4 unit rak sesuai hukum fisika & pendinginan data center, lalu nyalakan Rack!".into(),
            briefing: "Kamu ditugaskan merakit rak server produksi 4U untuk backend Rust Axum. Aturan emas data center: baterai UPS terberat WAJIB di dasar rak (1U bawah) agar rak tidak roboh, dan Patch Panel di puncak (4U atas) agar kabel rapi!".into(),
            intercom_start: "Mentor via Interkom: Perhatikan pusat gravitasi rak! Pasang UPS berat di paling bawah, lalu NAS, Server 1U Rust, dan Patch Panel di atas.".into(),
            intercom_complete: "Mentor via Interkom: Seluruh 4U Data Center menyala! UPS aktif, RAID-10 sinkron, dan server Rust Axum siap melayani trafik.".into(),
            monitor_boot_lines: vec![
                "DATACENTER RACK 4U — TELEMETRY ONLINE".into(),
                "UPS: 100% Sinewave | NAS: RAID-10 HEALTHY".into(),
                "NODE-1U: siberpress-axum listening on :443".into(),
                "FLAG UNLOCKED: FLAG{DATACENTER_RACK_ONLINE}".into(),
            ],
            theme: "rack".into(),
            flag: "FLAG{DATACENTER_RACK_ONLINE}".into(),
            powered_on: false,
            slots: vec![
                HardwareSlot {
                    id: "slot-patch".into(),
                    label: "Unit 4U (Atas): Patch Panel Cat6A".into(),
                    expected_part: "rack-patch".into(),
                    hint: "Manajemen kabel paling ringan duduk di puncak rak (Unit 4U).".into(),
                    installed_part: None,
                    pos: [0.75, 1.38, 0.0],
                    size: [1.35, 0.24, 0.78],
                    accent_hex: "#38bdf8".into(),
                },
                HardwareSlot {
                    id: "slot-server1u".into(),
                    label: "Unit 3U: Server 1U Rust/Axum".into(),
                    expected_part: "rack-server".into(),
                    hint: "Mesin komputasi utama tepat di bawah Patch Panel.".into(),
                    installed_part: None,
                    pos: [0.75, 1.0, 0.0],
                    size: [1.35, 0.3, 0.85],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-nas".into(),
                    label: "Unit 2U: Storage NAS RAID-10".into(),
                    expected_part: "rack-nas".into(),
                    hint: "Penyimpanan backup database duduk di atas UPS.".into(),
                    installed_part: None,
                    pos: [0.75, 0.62, 0.0],
                    size: [1.35, 0.32, 0.85],
                    accent_hex: "#22c55e".into(),
                },
                HardwareSlot {
                    id: "slot-ups".into(),
                    label: "Unit 1U (Bawah): UPS Battery 2000VA".into(),
                    expected_part: "rack-ups".into(),
                    hint: "Baterai terberat WAJIB di dasar rak agar pusat gravitasi stabil!".into(),
                    installed_part: None,
                    pos: [0.75, 0.24, 0.0],
                    size: [1.35, 0.36, 0.88],
                    accent_hex: "#dd2c1e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "rack-patch".into(),
                    label: "Patch Panel 24-Port".into(),
                    category: "Kabel".into(),
                    analogy: "Papan distribusi kabel rapi di puncak rak.".into(),
                    function_desc: "Mengorganisasi 24 terminasi kabel Cat6A tanpa kusut.".into(),
                    position_desc: "Unit 4U paling atas.".into(),
                    color_hex: "#0284c7".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.32, 0.18, -0.45],
                    desk_size: [0.95, 0.16, 0.36],
                },
                HardwarePart {
                    id: "rack-server".into(),
                    label: "Server 1U Rust Node".into(),
                    category: "Komputasi".into(),
                    analogy: "Mesin utama penjalan API Axum & sandbox.".into(),
                    function_desc: "Server rackmount 1U berkecepatan tinggi & hemat daya.".into(),
                    position_desc: "Unit 3U di bawah Patch Panel.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.32, 0.2, -0.02],
                    desk_size: [0.95, 0.2, 0.42],
                },
                HardwarePart {
                    id: "rack-nas".into(),
                    label: "NAS Backup RAID-10".into(),
                    category: "Storage".into(),
                    analogy: "Brankas cadangan data 4-bay hot-swap tahan disk rusak.".into(),
                    function_desc: "Menyimpan replika database SQLite/PostgreSQL otomatis.".into(),
                    position_desc: "Unit 2U di atas UPS.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.32, 0.22, 0.42],
                    desk_size: [0.95, 0.22, 0.42],
                },
                HardwarePart {
                    id: "rack-ups".into(),
                    label: "UPS 2000VA Sinewave".into(),
                    category: "Daya Cadangan".into(),
                    analogy: "Genset baterai berlayar LCD penahan listrik padam di dasar rak.".into(),
                    function_desc: "Menjaga server tetap menyala saat listrik PLN padam.".into(),
                    position_desc: "Unit 1U paling bawah (terberat).".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.32, 0.24, 0.86],
                    desk_size: [0.95, 0.26, 0.44],
                },
                HardwarePart {
                    id: "decoy-ext".into(),
                    label: "Stopkontak Plastik Rumahan".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Colokan tipis tanpa proteksi lonjakan listrik — bahaya kebakaran di data center!".into(),
                    function_desc: "Ekstensi listrik non-rackmount tanpa baterai cadangan.".into(),
                    position_desc: "DILARANG MASUK RAK DATA CENTER!".into(),
                    color_hex: "#7c3aed".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Data center wajib memakai UPS / PDU terstandar, bukan stopkontak plastik rumahan!"
                            .into(),
                    ),
                    desk_pos: [-0.35, 0.16, 0.82],
                    desk_size: [0.46, 0.12, 0.22],
                },
            ],
        };

        let forensics_lab = HardwareScenario {
            id: "forensics-lab".into(),
            case_id: "FOR-0911".into(),
            title: "Lab Forensik Disk & USB (Anti-Tamper)".into(),
            subtitle: "Rakit rantai forensik dengan Hardware Write-Blocker agar bukti sah & hash SHA-256 valid!".into(),
            briefing: "Sebuah SSD barang bukti harus dikloning untuk penyelidikan. Jika kamu mencolokkannya langsung pakai kabel USB biasa, OS bisa menulis metadata dan MERUSAK hash SHA-256 bukti! Pasang rantai aman: Evidence SSD -> Hardware Write-Blocker -> Imaging Dock -> Air-Gapped Console, lalu jalankan verifikasi!".into(),
            intercom_start: "Mentor via Interkom: Hati-hati! Jangan pakai kabel USB biasa ke bukti — WAJIB lewat Hardware Write-Blocker!".into(),
            intercom_complete: "Mentor via Interkom: Kloning bit-per-bit selesai! Hash SHA-256 identik 100% tanpa 1 bit pun berubah pada bukti asli.".into(),
            monitor_boot_lines: vec![
                "FORENSIC IMAGER v4.0 — WRITE-BLOCKER: LOCKED".into(),
                "SOURCE SHA-256 : 8f9c2a1d...4e71 [MATCH]".into(),
                "CLONE  SHA-256 : 8f9c2a1d...4e71 [VERIFIED]".into(),
                "FLAG UNLOCKED: FLAG{FORENSIK_DISK_HASH_VALID}".into(),
            ],
            theme: "forensics".into(),
            flag: "FLAG{FORENSIK_DISK_HASH_VALID}".into(),
            powered_on: false,
            slots: vec![
                HardwareSlot {
                    id: "slot-evidence".into(),
                    label: "Stasiun 1: Disk Bukti (Evidence SSD)".into(),
                    expected_part: "disk-evidence".into(),
                    hint: "Media barang bukti yang tersegel — tidak boleh disentuh tulis!".into(),
                    installed_part: None,
                    pos: [-0.25, 0.2, -0.32],
                    size: [0.54, 0.18, 0.56],
                    accent_hex: "#ffbf00".into(),
                },
                HardwareSlot {
                    id: "slot-blocker".into(),
                    label: "Stasiun 2: Hardware Write-Blocker".into(),
                    expected_part: "write-blocker".into(),
                    hint: "Jembatan proteksi satu arah (izinkan BACA, blokir 100% TULIS).".into(),
                    installed_part: None,
                    pos: [0.46, 0.24, -0.32],
                    size: [0.58, 0.24, 0.52],
                    accent_hex: "#dd2c1e".into(),
                },
                HardwareSlot {
                    id: "slot-dock".into(),
                    label: "Stasiun 3: SHA-256 Imaging Dock".into(),
                    expected_part: "imaging-dock".into(),
                    hint: "Mesin duplikator bit-per-bit yang menghitung hash SHA-256 otomatis.".into(),
                    installed_part: None,
                    pos: [0.46, 0.26, 0.36],
                    size: [0.6, 0.28, 0.52],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-workstation".into(),
                    label: "Stasiun 4: Air-Gapped Console".into(),
                    expected_part: "forensic-pc".into(),
                    hint: "Komputer analisis steril tanpa koneksi internet untuk memeriksa salinan.".into(),
                    installed_part: None,
                    pos: [1.18, 0.34, 0.36],
                    size: [0.66, 0.44, 0.52],
                    accent_hex: "#22c55e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "disk-evidence".into(),
                    label: "Evidence NVMe/USB".into(),
                    category: "Barang Bukti".into(),
                    analogy: "Amplop segel kuning pengadilan — tidak boleh dicoret 1 bit pun.".into(),
                    function_desc: "Disk target investigasi yang harus dijaga integritasnya.".into(),
                    position_desc: "Stasiun 1 (ujung paling awal rantai forensik).".into(),
                    color_hex: "#ca8a04".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.52, 0.16, -0.45],
                    desk_size: [0.46, 0.14, 0.48],
                },
                HardwarePart {
                    id: "write-blocker".into(),
                    label: "Write-Blocker Bridge".into(),
                    category: "Proteksi".into(),
                    analogy: "Kaca museum merah dengan kunci proteksi baca-saja.".into(),
                    function_desc: "Memblokir seluruh perintah WRITE ke disk bukti di level hardware.".into(),
                    position_desc: "Stasiun 2 tepat setelah Evidence SSD.".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.52, 0.2, 0.08],
                    desk_size: [0.5, 0.2, 0.44],
                },
                HardwarePart {
                    id: "imaging-dock".into(),
                    label: "SHA-256 Imaging Dock".into(),
                    category: "Duplikator".into(),
                    analogy: "Mesin duplikator dual-bay pencetak sidik jari SHA-256.".into(),
                    function_desc: "Membuat salinan raw image identik beserta checksum SHA-256.".into(),
                    position_desc: "Stasiun 3 menerima aliran read-only dari Write-Blocker.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.52, 0.22, 0.58],
                    desk_size: [0.52, 0.22, 0.44],
                },
                HardwarePart {
                    id: "forensic-pc".into(),
                    label: "Air-Gapped Console".into(),
                    category: "Analisis".into(),
                    analogy: "Workstation bedah steril tanpa koneksi internet.".into(),
                    function_desc: "Workstation offline untuk menganalisis salinan disk secara aman.".into(),
                    position_desc: "Stasiun 4 ujung akhir analisis.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-0.88, 0.28, 0.36],
                    desk_size: [0.54, 0.36, 0.44],
                },
                HardwarePart {
                    id: "decoy-usb".into(),
                    label: "Adapter USB Biasa (Read/Write)".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Colokan biasa tanpa pelindung — Windows/OS bisa langsung merusak bukti!".into(),
                    function_desc: "Mengizinkan OS menulis timestamp akses ke disk bukti.".into(),
                    position_desc: "JANGAN DIPAKAI UNTUK BARANG BUKTI!".into(),
                    color_hex: "#7c3aed".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Adapter USB biasa tidak memblokir perintah tulis (WRITE) sehingga bisa mencemari barang bukti & mengubah SHA-256!"
                            .into(),
                    ),
                    desk_pos: [-0.88, 0.16, -0.22],
                    desk_size: [0.42, 0.12, 0.3],
                },
            ],
        };

        Self {
            scenarios: vec![pc_desktop, office_network, server_rack, forensics_lab],
        }
    }

    pub fn list_scenarios(&self) -> &[HardwareScenario] {
        &self.scenarios
    }

    pub fn reset_scenario(&mut self, scenario_id: &str) {
        if let Some(scenario) = self.scenarios.iter_mut().find(|s| s.id == scenario_id) {
            for slot in &mut scenario.slots {
                slot.installed_part = None;
            }
            scenario.powered_on = false;
        }
    }

    pub fn install_part(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
    ) -> SlotValidationResult {
        self.install_part_lang(scenario_id, slot_id, part_id, false)
    }

    pub fn install_part_lang(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
        is_en: bool,
    ) -> SlotValidationResult {
        let Some(scenario) = self.scenarios.iter_mut().find(|s| s.id == scenario_id) else {
            return SlotValidationResult {
                ok: false,
                message: if is_en {
                    format!("Unknown 3D scenario: {scenario_id}")
                } else {
                    format!("Skenario 3D tidak dikenal: {scenario_id}")
                },
                intercom: if is_en {
                    "Mentor via Intercom: Scenario not found.".into()
                } else {
                    "Mentor via Interkom: Skenario tidak ditemukan.".into()
                },
                ready_for_power: false,
                powered_on: false,
                unlocked_flag: None,
            };
        };

        if let Some(part) = scenario.parts.iter().find(|p| p.id == part_id)
            && part.is_decoy
        {
            let reason = if is_en {
                match part.id.as_str() {
                    "decoy-charger" => "Decoy! An external laptop AC charger brick cannot replace an internal 650W ATX PSU inside a desktop PC!".into(),
                    "decoy-dongle" => "Decoy! A mini USB Wi-Fi dongle is not an internal PCIe Network Adapter + Rear I/O shield!".into(),
                    "decoy-laptop-gpu" => "Decoy! An MXM laptop GPU board with a loose wire pigtail does not fit a desktop PCIe x16 slot!".into(),
                    "decoy-hub" => "Decoy! A legacy 10Mbps Hub broadcasts every packet to all ports — insecure and prone to sniffing!".into(),
                    "decoy-ext" => "Decoy! A household plastic power strip has no battery backup and is unsafe for a 4U data center rack!".into(),
                    "decoy-usb" => "Decoy! A regular Read/Write USB adapter allows write commands and can contaminate forensic evidence SHA-256!".into(),
                    _ => "Decoy! This part does not belong in the target slot.".into(),
                }
            } else {
                part.decoy_reason
                    .clone()
                    .unwrap_or_else(|| "Komponen ini adalah jebakan (decoy)!".into())
            };
            return SlotValidationResult {
                ok: false,
                message: reason.clone(),
                intercom: if is_en {
                    format!("Mentor via Intercom: Careful! {reason}")
                } else {
                    format!("Mentor via Interkom: Hati-hati! {reason}")
                },
                ready_for_power: false,
                powered_on: scenario.powered_on,
                unlocked_flag: None,
            };
        }

        let Some(slot) = scenario.slots.iter_mut().find(|s| s.id == slot_id) else {
            return SlotValidationResult {
                ok: false,
                message: if is_en {
                    format!("Slot not found: {slot_id}")
                } else {
                    format!("Slot tidak ditemukan: {slot_id}")
                },
                intercom: if is_en {
                    "Mentor via Intercom: Click one of the glowing target slots on the 3D chassis."
                        .into()
                } else {
                    "Mentor via Interkom: Klik salah satu kotak slot yang menyala di model 3D."
                        .into()
                },
                ready_for_power: false,
                powered_on: scenario.powered_on,
                unlocked_flag: None,
            };
        };

        if slot.expected_part != part_id {
            let msg = if is_en {
                format!(
                    "Mismatch! '{}' does not accept '{part_id}'. Check Case File -> Parts & Function.",
                    slot.label
                )
            } else {
                format!(
                    "Tidak cocok! '{}' bukan untuk komponen '{part_id}'. Petunjuk: {}",
                    slot.label, slot.hint
                )
            };
            return SlotValidationResult {
                ok: false,
                message: msg,
                intercom: if is_en {
                    format!(
                        "Mentor via Intercom: Not the right fit for '{}' — open Case File -> Parts & Function to check its position!",
                        slot.label
                    )
                } else {
                    format!(
                        "Mentor via Interkom: Belum pas — cek Case File -> Parts & Function! ({})",
                        slot.hint
                    )
                },
                ready_for_power: false,
                powered_on: scenario.powered_on,
                unlocked_flag: None,
            };
        }

        slot.installed_part = Some(part_id.to_string());
        let slot_label = slot.label.clone();
        let ready = scenario
            .slots
            .iter()
            .all(|s| s.installed_part.as_deref() == Some(s.expected_part.as_str()));

        SlotValidationResult {
            ok: true,
            message: if ready {
                if is_en {
                    "All core components installed! Flip the red POWER switch to boot the monitor & unlock the Flag!".into()
                } else {
                    "Semua komponen inti terpasang presisi! Sekarang tekan tombol POWER merah untuk menyalakan monitor & membuka Flag!".into()
                }
            } else if is_en {
                format!("Snap! Installed '{part_id}' cleanly into '{slot_label}'.")
            } else {
                format!("Pas! Komponen '{part_id}' terpasang rapi di '{slot_label}'.")
            },
            intercom: if ready {
                if is_en {
                    "Mentor via Intercom: Perfect! Every core component is seated. Flip the red POWER switch on the chassis or HUD to boot!".into()
                } else {
                    "Mentor via Interkom: Sempurna! Seluruh komponen inti sudah masuk. Sekarang tekan tombol POWER merah di casing atau HUD untuk booting monitor!".into()
                }
            } else if is_en {
                format!(
                    "Mentor via Intercom: Nice! '{slot_label}' is seated. Pick the next part on the desk."
                )
            } else {
                format!(
                    "Mentor via Interkom: Bagus! '{slot_label}' beres. Lanjut pilih komponen berikutnya di atas meja."
                )
            },
            ready_for_power: ready,
            powered_on: scenario.powered_on,
            unlocked_flag: None,
        }
    }

    pub fn power_on(&mut self, scenario_id: &str) -> SlotValidationResult {
        self.power_on_lang(scenario_id, false)
    }

    pub fn power_on_lang(&mut self, scenario_id: &str, is_en: bool) -> SlotValidationResult {
        let Some(scenario) = self.scenarios.iter_mut().find(|s| s.id == scenario_id) else {
            return SlotValidationResult {
                ok: false,
                message: if is_en {
                    format!("Unknown 3D scenario: {scenario_id}")
                } else {
                    format!("Skenario 3D tidak dikenal: {scenario_id}")
                },
                intercom: if is_en {
                    "Mentor via Intercom: Scenario not found.".into()
                } else {
                    "Mentor via Interkom: Skenario tidak ditemukan.".into()
                },
                ready_for_power: false,
                powered_on: false,
                unlocked_flag: None,
            };
        };

        let missing: Vec<String> = scenario
            .slots
            .iter()
            .filter(|s| s.installed_part.as_deref() != Some(s.expected_part.as_str()))
            .map(|s| s.label.clone())
            .collect();

        if !missing.is_empty() {
            let msg = if is_en {
                format!(
                    "Cannot boot yet! {} slot(s) still empty: {}",
                    missing.len(),
                    missing.join(", ")
                )
            } else {
                format!(
                    "Belum bisa booting! Masih ada {} slot kosong: {}",
                    missing.len(),
                    missing.join(", ")
                )
            };
            return SlotValidationResult {
                ok: false,
                message: msg,
                intercom: if is_en {
                    format!(
                        "Mentor via Intercom: POST BIOS failed — install the remaining {} core component(s) first!",
                        missing.len()
                    )
                } else {
                    format!(
                        "Mentor via Interkom: POST BIOS gagal — lengkapi dulu {} komponen yang masih kurang!",
                        missing.len()
                    )
                },
                ready_for_power: false,
                powered_on: false,
                unlocked_flag: None,
            };
        }

        scenario.powered_on = true;
        SlotValidationResult {
            ok: true,
            message: if is_en {
                format!(
                    "POWER ON! System booted cleanly! Flag unlocked: {}",
                    scenario.flag
                )
            } else {
                format!(
                    "POWER ON! Monitor menyala & booting berhasil! Flag terbuka otomatis: {}",
                    scenario.flag
                )
            },
            intercom: if is_en {
                format!(
                    "Mentor via Intercom: Brilliant! System online & POST passed! Flag {} unlocked automatically!",
                    scenario.flag
                )
            } else {
                scenario.intercom_complete.clone()
            },
            ready_for_power: true,
            powered_on: true,
            unlocked_flag: Some(scenario.flag.clone()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_decoy_parts_and_boots_all_four_cold_boot_scenarios() {
        let mut engine = HardwareLabEngine::new();
        assert_eq!(engine.list_scenarios().len(), 4);
        assert_eq!(engine.list_scenarios()[0].slots.len(), 7);
        assert_eq!(engine.list_scenarios()[0].parts.len(), 10);

        for decoy in ["decoy-charger", "decoy-dongle", "decoy-laptop-gpu"] {
            let decoy_res = engine.install_part("pc-desktop", "slot-gpu", decoy);
            assert!(!decoy_res.ok);
            assert!(decoy_res.message.contains("Decoy"));
        }

        assert!(!engine.power_on("pc-desktop").ok);

        let pairs: Vec<(String, Vec<(String, String)>)> = engine
            .list_scenarios()
            .iter()
            .map(|sc| {
                (
                    sc.id.clone(),
                    sc.slots
                        .iter()
                        .map(|s| (s.id.clone(), s.expected_part.clone()))
                        .collect(),
                )
            })
            .collect();

        for (sc_id, slots) in pairs {
            for (slot_id, part_id) in slots {
                let res = engine.install_part(&sc_id, &slot_id, &part_id);
                assert!(res.ok);
            }
            let boot = engine.power_on(&sc_id);
            assert!(boot.ok);
            assert!(boot.powered_on);
            assert!(boot.unlocked_flag.is_some());
        }
    }
}
