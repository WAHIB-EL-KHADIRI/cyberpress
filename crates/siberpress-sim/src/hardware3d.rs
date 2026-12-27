//! Cold Boot Edition data-driven 3D hardware, network, server-rack, and disk-forensics engine.
//! Supports genuine parts + decoy parts on a 3D workbench, diegetic Case File briefings,
//! Intercom mentor dialogue, and physical Power-On monitor boot verification.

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
            title: "Cold Boot: Rakit PC Desktop (Ryzen 7 + DDR5)".into(),
            subtitle: "Inspeksi komponen di meja, hindari komponen jebakan (decoy), pasang ke casing, lalu tekan tombol POWER!".into(),
            briefing: "Tim forensik menemukan sebuah workstation yang sengaja dibongkar sebelum penyitaan. Di atas meja terdapat 5 komponen inti dan 2 komponen jebakan (decoy). Tugasmu: kenali fungsi tiap komponen lewat Case File, pasang hanya 5 komponen inti ke slot yang tepat, lalu tekan tombol POWER merah untuk booting layar monitor dan mengambil Evidence Flag!".into(),
            intercom_start: "Mentor via Interkom: Selamat datang di Lab Cold Boot! Buka Case File di kiri atas kalau ragu, pilih komponen di atas meja sebelah kiri, lalu klik slot tujuannya di casing PC.".into(),
            intercom_complete: "Mentor via Interkom: MANTAP! Monitor menyala sempurna dan POST BIOS lulus! Evidence Flag sudah tercatat otomatis di progresmu.".into(),
            monitor_boot_lines: vec![
                "SIBERPRESS UEFI BIOS v2.0 — POST OK".into(),
                "CPU: AMD Ryzen 7 8C/16T  |  RAM: 16384 MB DDR5".into(),
                "BOOT: NVMe0n1p1 -> SiberPress OS Ready".into(),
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
                    hint: "Otak pemroses instruksi duduk tepat di tengah socket motherboard.".into(),
                    installed_part: None,
                    pos: [0.68, 0.24, -0.22],
                    size: [0.46, 0.14, 0.46],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-ram".into(),
                    label: "Slot DIMM DDR5 (RAM)".into(),
                    expected_part: "ram-ddr5".into(),
                    hint: "Slot memori panjang tipis sejajar di sisi kanan socket CPU.".into(),
                    installed_part: None,
                    pos: [1.18, 0.28, -0.22],
                    size: [0.22, 0.28, 0.62],
                    accent_hex: "#22c55e".into(),
                },
                HardwareSlot {
                    id: "slot-nvme".into(),
                    label: "Slot M.2 NVMe (Storage)".into(),
                    expected_part: "ssd-nvme".into(),
                    hint: "Slot tipis horizontal untuk SSD NVMe di bawah socket CPU.".into(),
                    installed_part: None,
                    pos: [0.76, 0.22, 0.22],
                    size: [0.58, 0.1, 0.18],
                    accent_hex: "#ffbf00".into(),
                },
                HardwareSlot {
                    id: "slot-gpu".into(),
                    label: "Slot PCIe x16 (GPU 3D)".into(),
                    expected_part: "gpu-rtx".into(),
                    hint: "Slot ekspansi panjang di bagian bawah motherboard untuk kartu grafis.".into(),
                    installed_part: None,
                    pos: [0.82, 0.34, 0.56],
                    size: [1.05, 0.26, 0.36],
                    accent_hex: "#ff5206".into(),
                },
                HardwareSlot {
                    id: "slot-psu".into(),
                    label: "Bay PSU 650W (Power)".into(),
                    expected_part: "psu-650w".into(),
                    hint: "Kompartemen pojok kiri bawah casing untuk penyuplai listrik utama.".into(),
                    installed_part: None,
                    pos: [0.16, 0.32, 0.58],
                    size: [0.58, 0.36, 0.52],
                    accent_hex: "#dd2c1e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "cpu-ryzen".into(),
                    label: "CPU Ryzen 7 8C/16T".into(),
                    category: "Prosesor".into(),
                    analogy: "Otak koki utama — menjalankan kode program & instruksi OS.".into(),
                    function_desc: "Mengeksekusi instruksi aritmatika, logika, dan proses OS.".into(),
                    position_desc: "Tengah atas motherboard pada Socket AM5.".into(),
                    color_hex: "#94a3b8".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.45, 0.16, -0.42],
                    desk_size: [0.38, 0.1, 0.38],
                },
                HardwarePart {
                    id: "ram-ddr5".into(),
                    label: "RAM 16GB DDR5".into(),
                    category: "Memori Cepat".into(),
                    analogy: "Meja dapur sementara (Stack & Heap hidup di sini).".into(),
                    function_desc: "Menyimpan data program aktif dengan akses nanodetik (volatile).".into(),
                    position_desc: "Slot DIMM memanjang di sisi kanan CPU.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-0.95, 0.16, -0.42],
                    desk_size: [0.16, 0.12, 0.56],
                },
                HardwarePart {
                    id: "ssd-nvme".into(),
                    label: "NVMe SSD 512GB".into(),
                    category: "Storage".into(),
                    analogy: "Lemari arsip permanen — data aman walau listrik mati.".into(),
                    function_desc: "Menyimpan OS, aplikasi, dan file bukti secara permanen.".into(),
                    position_desc: "Slot M.2 datar tepat di bawah CPU.".into(),
                    color_hex: "#eab308".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.38, 0.15, 0.08],
                    desk_size: [0.52, 0.07, 0.18],
                },
                HardwarePart {
                    id: "gpu-rtx".into(),
                    label: "GPU Dual-Fan 3D".into(),
                    category: "Grafis".into(),
                    analogy: "Ribuan asisten paralel untuk menggambar tampilan ke monitor.".into(),
                    function_desc: "Memproses output display monitor & akselerasi grafis 3D.".into(),
                    position_desc: "Slot PCIe x16 di area bawah motherboard.".into(),
                    color_hex: "#ea580c".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.22, 0.2, 0.56],
                    desk_size: [0.88, 0.18, 0.34],
                },
                HardwarePart {
                    id: "psu-650w".into(),
                    label: "PSU 650W 80+ Gold".into(),
                    category: "Daya".into(),
                    analogy: "Jantung penyuplai arus listrik stabil ke seluruh komponen.".into(),
                    function_desc: "Mengubah arus AC stopkontak menjadi DC 12V/5V/3.3V stabil.".into(),
                    position_desc: "Kompartemen daya di pojok kiri bawah casing.".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.85, 0.24, 0.48],
                    desk_size: [0.46, 0.3, 0.44],
                },
                HardwarePart {
                    id: "decoy-sound".into(),
                    label: "Kartu Sound Blaster 1999".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Perangkat audio kuno ISA — tidak diperlukan untuk booting PC modern.".into(),
                    function_desc: "Kartu suara PCI/ISA jadul tanpa driver UEFI modern.".into(),
                    position_desc: "TIDAK PERLU DIPASANG (tinggalkan di meja!).".into(),
                    color_hex: "#7c3aed".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Kartu audio jadul 1999 ini tidak kompatibel dengan motherboard AM5 dan tidak dibutuhkan agar sistem menyala."
                            .into(),
                    ),
                    desk_pos: [-0.88, 0.16, 0.12],
                    desk_size: [0.34, 0.1, 0.24],
                },
                HardwarePart {
                    id: "decoy-floppy".into(),
                    label: "Disket Drive 3.5\" Rusak".into(),
                    category: "Jebakan (Decoy)".into(),
                    analogy: "Pembaca disket kuno berkarat — bukan komponen boot NVMe.".into(),
                    function_desc: "Drive disket legacy dengan pin bengkok.".into(),
                    position_desc: "TIDAK PERLU DIPASANG (tinggalkan di meja!).".into(),
                    color_hex: "#64748b".into(),
                    is_decoy: true,
                    decoy_reason: Some(
                        "Jebakan (Decoy)! Floppy drive kuno ini tidak dipakai di workstation NVMe modern. Baca Case File -> Parts & Function!"
                            .into(),
                    ),
                    desk_pos: [-1.88, 0.16, -0.05],
                    desk_size: [0.34, 0.12, 0.36],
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
                    desk_pos: [-1.45, 0.2, -0.45],
                    desk_size: [0.48, 0.2, 0.4],
                },
                HardwarePart {
                    id: "router-core".into(),
                    label: "Core Router Dual-WAN".into(),
                    category: "Layer 3".into(),
                    analogy: "Polisi lalu lintas alamat IP & NAT antar jaringan.".into(),
                    function_desc: "Mengatur rute paket antar WAN dan LAN (Gateway).".into(),
                    position_desc: "Bay 2 tepat setelah Modem ISP.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.45, 0.2, 0.05],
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
                    desk_pos: [-1.45, 0.2, 0.55],
                    desk_size: [0.52, 0.22, 0.42],
                },
                HardwarePart {
                    id: "switch-24p".into(),
                    label: "Managed Switch 24P".into(),
                    category: "Layer 2 LAN".into(),
                    analogy: "Terminal colokan cerdas dengan pemisah VLAN per divisi.".into(),
                    function_desc: "Meneruskan frame Ethernet berdasarkan MAC Address & VLAN.".into(),
                    position_desc: "Bay 4 untuk distribusi ke seluruh workstation LAN.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-0.88, 0.2, 0.35],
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
                    desk_pos: [-0.88, 0.2, -0.25],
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
                    desk_pos: [-1.25, 0.18, -0.48],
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
                    desk_pos: [-1.25, 0.2, -0.05],
                    desk_size: [0.95, 0.2, 0.42],
                },
                HardwarePart {
                    id: "rack-nas".into(),
                    label: "NAS Backup RAID-10".into(),
                    category: "Storage".into(),
                    analogy: "Brankas cadangan data tahan disk rusak.".into(),
                    function_desc: "Menyimpan replika database SQLite/PostgreSQL otomatis.".into(),
                    position_desc: "Unit 2U di atas UPS.".into(),
                    color_hex: "#16a34a".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.25, 0.22, 0.4],
                    desk_size: [0.95, 0.22, 0.42],
                },
                HardwarePart {
                    id: "rack-ups".into(),
                    label: "UPS 2000VA Sinewave".into(),
                    category: "Daya Cadangan".into(),
                    analogy: "Genset baterai penahan listrik padam di dasar rak.".into(),
                    function_desc: "Menjaga server tetap menyala saat listrik PLN padam.".into(),
                    position_desc: "Unit 1U paling bawah (terberat).".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.25, 0.24, 0.85],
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
                "FORENSIC IMAGER v2.0 — WRITE-BLOCKER: LOCKED".into(),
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
                    analogy: "Amplop segel pengadilan — tidak boleh dicoret 1 bit pun.".into(),
                    function_desc: "Disk target investigasi yang harus dijaga integritasnya.".into(),
                    position_desc: "Stasiun 1 (ujung paling awal rantai forensik).".into(),
                    color_hex: "#ca8a04".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.45, 0.16, -0.45],
                    desk_size: [0.46, 0.14, 0.48],
                },
                HardwarePart {
                    id: "write-blocker".into(),
                    label: "Write-Blocker Bridge".into(),
                    category: "Proteksi".into(),
                    analogy: "Kaca museum: boleh dilihat & difoto, mustahil diubah.".into(),
                    function_desc: "Memblokir seluruh perintah WRITE ke disk bukti di level hardware.".into(),
                    position_desc: "Stasiun 2 tepat setelah Evidence SSD.".into(),
                    color_hex: "#dc2626".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.45, 0.2, 0.08],
                    desk_size: [0.5, 0.2, 0.44],
                },
                HardwarePart {
                    id: "imaging-dock".into(),
                    label: "SHA-256 Imaging Dock".into(),
                    category: "Duplikator".into(),
                    analogy: "Mesin fotokopi forensik pencetak sidik jari SHA-256.".into(),
                    function_desc: "Membuat salinan raw image identik beserta checksum SHA-256.".into(),
                    position_desc: "Stasiun 3 menerima aliran read-only dari Write-Blocker.".into(),
                    color_hex: "#2563eb".into(),
                    is_decoy: false,
                    decoy_reason: None,
                    desk_pos: [-1.45, 0.22, 0.58],
                    desk_size: [0.52, 0.22, 0.44],
                },
                HardwarePart {
                    id: "forensic-pc".into(),
                    label: "Air-Gapped Console".into(),
                    category: "Analisis".into(),
                    analogy: "Ruang bedah steril tanpa koneksi internet.".into(),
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

    pub fn install_part(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
    ) -> SlotValidationResult {
        let Some(scenario) = self.scenarios.iter_mut().find(|s| s.id == scenario_id) else {
            return SlotValidationResult {
                ok: false,
                message: format!("Skenario 3D tidak dikenal: {scenario_id}"),
                intercom: "Mentor via Interkom: Skenario tidak ditemukan.".into(),
                ready_for_power: false,
                powered_on: false,
                unlocked_flag: None,
            };
        };

        if let Some(part) = scenario.parts.iter().find(|p| p.id == part_id)
            && part.is_decoy
        {
            let reason = part
                .decoy_reason
                .clone()
                .unwrap_or_else(|| "Komponen ini adalah jebakan (decoy)!".into());
            return SlotValidationResult {
                ok: false,
                message: reason.clone(),
                intercom: format!("Mentor via Interkom: Hati-hati! {reason}"),
                ready_for_power: false,
                powered_on: scenario.powered_on,
                unlocked_flag: None,
            };
        }

        let Some(slot) = scenario.slots.iter_mut().find(|s| s.id == slot_id) else {
            return SlotValidationResult {
                ok: false,
                message: format!("Slot tidak ditemukan: {slot_id}"),
                intercom:
                    "Mentor via Interkom: Klik salah satu kotak slot yang menyala di model 3D."
                        .into(),
                ready_for_power: false,
                powered_on: scenario.powered_on,
                unlocked_flag: None,
            };
        };

        if slot.expected_part != part_id {
            let msg = format!(
                "Tidak cocok! '{}' bukan untuk komponen '{part_id}'. Petunjuk: {}",
                slot.label, slot.hint
            );
            return SlotValidationResult {
                ok: false,
                message: msg,
                intercom: format!(
                    "Mentor via Interkom: Belum pas — cek Case File -> Parts & Function! ({})",
                    slot.hint
                ),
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
                "Semua komponen inti terpasang presisi! Sekarang tekan tombol POWER merah untuk menyalakan monitor & membuka Flag!"
                    .into()
            } else {
                format!("Pas! Komponen '{part_id}' terpasang rapi di '{slot_label}'.")
            },
            intercom: if ready {
                "Mentor via Interkom: Sempurna! Seluruh komponen inti sudah masuk. Sekarang tekan tombol POWER merah di casing atau HUD untuk booting monitor!".into()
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

    /// Press the physical Power Button once all genuine components are installed.
    pub fn power_on(&mut self, scenario_id: &str) -> SlotValidationResult {
        let Some(scenario) = self.scenarios.iter_mut().find(|s| s.id == scenario_id) else {
            return SlotValidationResult {
                ok: false,
                message: format!("Skenario 3D tidak dikenal: {scenario_id}"),
                intercom: "Mentor via Interkom: Skenario tidak ditemukan.".into(),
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
            let msg = format!(
                "Belum bisa booting! Masih ada {} slot kosong: {}",
                missing.len(),
                missing.join(", ")
            );
            return SlotValidationResult {
                ok: false,
                message: msg,
                intercom: format!(
                    "Mentor via Interkom: POST BIOS gagal — lengkapi dulu {} komponen yang masih kurang!",
                    missing.len()
                ),
                ready_for_power: false,
                powered_on: false,
                unlocked_flag: None,
            };
        }

        scenario.powered_on = true;
        SlotValidationResult {
            ok: true,
            message: format!(
                "POWER ON! Monitor menyala & booting berhasil! Flag terbuka otomatis: {}",
                scenario.flag
            ),
            intercom: scenario.intercom_complete.clone(),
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

        // Decoy must be rejected
        let decoy_res = engine.install_part("pc-desktop", "slot-gpu", "decoy-sound");
        assert!(!decoy_res.ok);
        assert!(decoy_res.message.contains("Decoy"));

        // Premature power-on must fail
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
