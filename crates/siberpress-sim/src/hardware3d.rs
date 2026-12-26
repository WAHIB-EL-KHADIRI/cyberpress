//! Data-driven 3D hardware, network, server-rack, and disk-forensics assembly validator.
//! Every scenario exports 3D slot geometry & metadata in JSON so the Three.js WebGL
//! workbench renders directly from Rust's authoritative configuration.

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
    pub color_hex: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareScenario {
    pub id: String,
    pub title: String,
    pub subtitle: String,
    pub theme: String,
    pub flag: String,
    pub slots: Vec<HardwareSlot>,
    pub parts: Vec<HardwarePart>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SlotValidationResult {
    pub ok: bool,
    pub message: String,
    pub scenario_completed: bool,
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
            title: "Rakit PC Desktop (Ryzen 7 + DDR5)".into(),
            subtitle: "Pasang CPU, RAM, NVMe, GPU, dan PSU ke chassis 3D lalu nyalakan sistem."
                .into(),
            theme: "pc".into(),
            flag: "FLAG{HARDWARE_PC_RYZEN_MENYALA}".into(),
            slots: vec![
                HardwareSlot {
                    id: "slot-cpu".into(),
                    label: "Socket AM5 (CPU)".into(),
                    expected_part: "cpu-ryzen".into(),
                    hint: "Otak pemroses instruksi duduk di tengah atas motherboard.".into(),
                    installed_part: None,
                    pos: [-0.45, 0.85, -0.35],
                    size: [0.62, 0.62, 0.16],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-ram".into(),
                    label: "Slot DIMM DDR5 (RAM)".into(),
                    expected_part: "ram-ddr5".into(),
                    hint: "Meja kerja cepat sementara yang berdiri vertikal di sebelah kanan CPU."
                        .into(),
                    installed_part: None,
                    pos: [0.42, 0.85, -0.32],
                    size: [0.34, 0.88, 0.16],
                    accent_hex: "#22c55e".into(),
                },
                HardwareSlot {
                    id: "slot-nvme".into(),
                    label: "Slot M.2 NVMe (Storage)".into(),
                    expected_part: "ssd-nvme".into(),
                    hint: "Lemari penyimpanan permanen tipis yang menempel datar di motherboard."
                        .into(),
                    installed_part: None,
                    pos: [-0.35, 0.25, -0.34],
                    size: [0.82, 0.22, 0.12],
                    accent_hex: "#ffbf00".into(),
                },
                HardwareSlot {
                    id: "slot-gpu".into(),
                    label: "Slot PCIe x16 (GPU 3D)".into(),
                    expected_part: "gpu-rtx".into(),
                    hint: "Kartu grafis panjang horizontal untuk merender 3D & akselerasi paralel."
                        .into(),
                    installed_part: None,
                    pos: [-0.15, -0.18, 0.05],
                    size: [1.55, 0.34, 0.72],
                    accent_hex: "#ff5206".into(),
                },
                HardwareSlot {
                    id: "slot-psu".into(),
                    label: "Bay PSU 650W (Power)".into(),
                    expected_part: "psu-650w".into(),
                    hint: "Sumber daya listrik utama di kompartemen bawah casing PC.".into(),
                    installed_part: None,
                    pos: [-0.75, -0.92, 0.0],
                    size: [0.95, 0.52, 0.85],
                    accent_hex: "#dd2c1e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "cpu-ryzen".into(),
                    label: "CPU Ryzen 7 8C/16T".into(),
                    category: "Prosesor".into(),
                    analogy: "Otak koki utama — menjalankan kode program & instruksi OS.".into(),
                    color_hex: "#64748b".into(),
                },
                HardwarePart {
                    id: "ram-ddr5".into(),
                    label: "RAM 16GB DDR5".into(),
                    category: "Memori Cepat".into(),
                    analogy: "Meja dapur sementara (Stack & Heap hidup di sini).".into(),
                    color_hex: "#16a34a".into(),
                },
                HardwarePart {
                    id: "ssd-nvme".into(),
                    label: "NVMe SSD 512GB".into(),
                    category: "Storage".into(),
                    analogy: "Lemari arsip permanen — data aman walau listrik mati.".into(),
                    color_hex: "#eab308".into(),
                },
                HardwarePart {
                    id: "gpu-rtx".into(),
                    label: "GPU 3D Workstation".into(),
                    category: "Grafis".into(),
                    analogy: "Ribuan asisten mini untuk menggambar 3D & komputasi paralel.".into(),
                    color_hex: "#ea580c".into(),
                },
                HardwarePart {
                    id: "psu-650w".into(),
                    label: "PSU 650W 80+ Gold".into(),
                    category: "Daya".into(),
                    analogy: "Jantung penyuplai arus stabil ke seluruh komponen.".into(),
                    color_hex: "#dc2626".into(),
                },
            ],
        };

        let office_network = HardwareScenario {
            id: "office-network".into(),
            title: "Rakit Jaringan Kantor (ISP -> Firewall -> Switch)".into(),
            subtitle: "Susun jalur jaringan kantor yang aman dari kabel fiber ISP hingga LAN."
                .into(),
            theme: "network".into(),
            flag: "FLAG{JARINGAN_KANTOR_TERHUBUNG}".into(),
            slots: vec![
                HardwareSlot {
                    id: "slot-modem".into(),
                    label: "Bay 1: Modem ONT Fiber ISP".into(),
                    expected_part: "modem-isp".into(),
                    hint: "Penerjemah sinyal optik dari provider internet ke Ethernet.".into(),
                    installed_part: None,
                    pos: [-1.45, 0.15, 0.0],
                    size: [0.68, 0.34, 0.65],
                    accent_hex: "#38bdf8".into(),
                },
                HardwareSlot {
                    id: "slot-router".into(),
                    label: "Bay 2: Core Router NAT".into(),
                    expected_part: "router-core".into(),
                    hint: "Pengatur lalu lintas antar jaringan (WAN <-> LAN) dengan IP gateway."
                        .into(),
                    installed_part: None,
                    pos: [-0.48, 0.15, 0.0],
                    size: [0.76, 0.36, 0.72],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-fw".into(),
                    label: "Bay 3: Hardware Firewall UFW".into(),
                    expected_part: "firewall-box".into(),
                    hint: "Satpam gerbang penyaring port TCP/UDP sebelum masuk jaringan internal."
                        .into(),
                    installed_part: None,
                    pos: [0.48, 0.15, 0.0],
                    size: [0.76, 0.36, 0.72],
                    accent_hex: "#ff5206".into(),
                },
                HardwareSlot {
                    id: "slot-switch".into(),
                    label: "Bay 4: Managed Switch 24-Port".into(),
                    expected_part: "switch-24p".into(),
                    hint: "Pembagi kabel LAN Cat6 ke semua PC kantor & pemisah VLAN.".into(),
                    installed_part: None,
                    pos: [1.48, 0.15, 0.0],
                    size: [0.88, 0.34, 0.72],
                    accent_hex: "#22c55e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "modem-isp".into(),
                    label: "Modem ONT Fiber".into(),
                    category: "WAN Entry".into(),
                    analogy: "Gerbang masuk sinyal cahaya internet dari luar gedung.".into(),
                    color_hex: "#0284c7".into(),
                },
                HardwarePart {
                    id: "router-core".into(),
                    label: "Core Router Dual-WAN".into(),
                    category: "Layer 3".into(),
                    analogy: "Polisi lalu lintas alamat IP (routing & NAT).".into(),
                    color_hex: "#2563eb".into(),
                },
                HardwarePart {
                    id: "firewall-box".into(),
                    label: "Firewall Appliance".into(),
                    category: "Keamanan".into(),
                    analogy: "Satpam pemeriksa nomor port & blokir trafik berbahaya.".into(),
                    color_hex: "#ea580c".into(),
                },
                HardwarePart {
                    id: "switch-24p".into(),
                    label: "Managed Switch 24P".into(),
                    category: "Layer 2 LAN".into(),
                    analogy: "Terminal colokan rapi untuk 24 komputer & server internal.".into(),
                    color_hex: "#16a34a".into(),
                },
            ],
        };

        let server_rack = HardwareScenario {
            id: "server-rack".into(),
            title: "Server Rack Data Center 4U (Rust + Axum)".into(),
            subtitle: "Susun rak server dari UPS di bawah sampai Patch Panel & Rust Node di atas."
                .into(),
            theme: "rack".into(),
            flag: "FLAG{DATACENTER_RACK_ONLINE}".into(),
            slots: vec![
                HardwareSlot {
                    id: "slot-patch".into(),
                    label: "Unit 4U (Atas): Patch Panel Cat6A".into(),
                    expected_part: "rack-patch".into(),
                    hint: "Pengatur kabel jaringan paling atas agar manajemen kabel rapi.".into(),
                    installed_part: None,
                    pos: [0.0, 1.05, 0.0],
                    size: [1.85, 0.32, 0.95],
                    accent_hex: "#38bdf8".into(),
                },
                HardwareSlot {
                    id: "slot-server1u".into(),
                    label: "Unit 3U: Server 1U Rust/Axum".into(),
                    expected_part: "rack-server".into(),
                    hint: "Mesin utama penjalan backend Axum, API, dan kontainer sandbox.".into(),
                    installed_part: None,
                    pos: [0.0, 0.42, 0.0],
                    size: [1.85, 0.42, 1.1],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-nas".into(),
                    label: "Unit 2U: Storage NAS RAID-10".into(),
                    expected_part: "rack-nas".into(),
                    hint: "Penyimpanan backup otomatis database SQLite/PostgreSQL.".into(),
                    installed_part: None,
                    pos: [0.0, -0.25, 0.0],
                    size: [1.85, 0.48, 1.1],
                    accent_hex: "#22c55e".into(),
                },
                HardwareSlot {
                    id: "slot-ups".into(),
                    label: "Unit 1U (Bawah): UPS Battery 2000VA".into(),
                    expected_part: "rack-ups".into(),
                    hint:
                        "Baterai paling berat wajib di dasar rak agar rak stabil & anti mati lampu."
                            .into(),
                    installed_part: None,
                    pos: [0.0, -0.95, 0.0],
                    size: [1.85, 0.56, 1.12],
                    accent_hex: "#dd2c1e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "rack-patch".into(),
                    label: "Patch Panel 24-Port".into(),
                    category: "Kabel".into(),
                    analogy: "Papan distribusi kabel rapi di puncak rak.".into(),
                    color_hex: "#0284c7".into(),
                },
                HardwarePart {
                    id: "rack-server".into(),
                    label: "Server 1U Rust Node".into(),
                    category: "Komputasi".into(),
                    analogy: "Otak server produksi untuk backend & simulasi.".into(),
                    color_hex: "#2563eb".into(),
                },
                HardwarePart {
                    id: "rack-nas".into(),
                    label: "NAS Backup RAID-10".into(),
                    category: "Storage".into(),
                    analogy: "Brankas cadangan data agar tahan disk rusak.".into(),
                    color_hex: "#16a34a".into(),
                },
                HardwarePart {
                    id: "rack-ups".into(),
                    label: "UPS 2000VA Sinewave".into(),
                    category: "Daya Cadangan".into(),
                    analogy: "Genset instan penahan listrik padam di dasar rak.".into(),
                    color_hex: "#dc2626".into(),
                },
            ],
        };

        let forensics_lab = HardwareScenario {
            id: "forensics-lab".into(),
            title: "Lab Forensik Disk & USB (Anti-Tamper)".into(),
            subtitle: "Rakit stasiun forensik digital dengan Write-Blocker agar bukti tetap sah."
                .into(),
            theme: "forensics".into(),
            flag: "FLAG{FORENSIK_DISK_HASH_VALID}".into(),
            slots: vec![
                HardwareSlot {
                    id: "slot-evidence".into(),
                    label: "Stasiun 1: Disk Bukti (Evidence SSD)".into(),
                    expected_part: "disk-evidence".into(),
                    hint: "Media penyimpanan barang bukti yang TIDAK BOLEH dimodifikasi isinya."
                        .into(),
                    installed_part: None,
                    pos: [-1.42, 0.15, 0.0],
                    size: [0.68, 0.24, 0.85],
                    accent_hex: "#ffbf00".into(),
                },
                HardwareSlot {
                    id: "slot-blocker".into(),
                    label: "Stasiun 2: Hardware Write-Blocker".into(),
                    expected_part: "write-blocker".into(),
                    hint: "Pelindung satu arah: boleh BACA bukti, blokir 100% operasi TULIS."
                        .into(),
                    installed_part: None,
                    pos: [-0.48, 0.18, 0.0],
                    size: [0.74, 0.34, 0.74],
                    accent_hex: "#dd2c1e".into(),
                },
                HardwareSlot {
                    id: "slot-dock".into(),
                    label: "Stasiun 3: Forensic Imaging Dock".into(),
                    expected_part: "imaging-dock".into(),
                    hint: "Mesin kloning bit-per-bit + penghitung hash SHA-256 otomatis.".into(),
                    installed_part: None,
                    pos: [0.48, 0.18, 0.0],
                    size: [0.76, 0.38, 0.76],
                    accent_hex: "#004cff".into(),
                },
                HardwareSlot {
                    id: "slot-workstation".into(),
                    label: "Stasiun 4: Forensic Analysis Console".into(),
                    expected_part: "forensic-pc".into(),
                    hint: "Komputer analis terisolasi (air-gapped) untuk memeriksa salinan image."
                        .into(),
                    installed_part: None,
                    pos: [1.45, 0.38, 0.0],
                    size: [0.88, 0.78, 0.65],
                    accent_hex: "#22c55e".into(),
                },
            ],
            parts: vec![
                HardwarePart {
                    id: "disk-evidence".into(),
                    label: "Evidence NVMe/USB".into(),
                    category: "Barang Bukti".into(),
                    analogy: "Amplop segel pengadilan — tidak boleh disentuh langsung.".into(),
                    color_hex: "#ca8a04".into(),
                },
                HardwarePart {
                    id: "write-blocker".into(),
                    label: "Write-Blocker Bridge".into(),
                    category: "Proteksi".into(),
                    analogy: "Kaca museum: bisa dilihat/difoto, mustahil dicoret.".into(),
                    color_hex: "#dc2626".into(),
                },
                HardwarePart {
                    id: "imaging-dock".into(),
                    label: "SHA-256 Imaging Dock".into(),
                    category: "Duplikator".into(),
                    analogy: "Mesin fotokopi forensik yang mencetak sidik jari SHA-256.".into(),
                    color_hex: "#2563eb".into(),
                },
                HardwarePart {
                    id: "forensic-pc".into(),
                    label: "Air-Gapped Console".into(),
                    category: "Analisis".into(),
                    analogy: "Ruang bedah steril tanpa koneksi internet untuk analisis aman."
                        .into(),
                    color_hex: "#16a34a".into(),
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
                scenario_completed: false,
                unlocked_flag: None,
            };
        };

        let Some(slot) = scenario.slots.iter_mut().find(|s| s.id == slot_id) else {
            return SlotValidationResult {
                ok: false,
                message: format!("Slot tidak ditemukan: {slot_id}"),
                scenario_completed: false,
                unlocked_flag: None,
            };
        };

        if slot.expected_part != part_id {
            return SlotValidationResult {
                ok: false,
                message: format!(
                    "Tidak cocok! '{}' bukan untuk komponen '{part_id}'. Petunjuk: {}",
                    slot.label, slot.hint
                ),
                scenario_completed: false,
                unlocked_flag: None,
            };
        }

        slot.installed_part = Some(part_id.to_string());
        let slot_label = slot.label.clone();
        let completed = scenario
            .slots
            .iter()
            .all(|s| s.installed_part.as_deref() == Some(s.expected_part.as_str()));

        SlotValidationResult {
            ok: true,
            message: if completed {
                format!(
                    "Mantap! Semua komponen terpasang presisi — sistem menyala! Flag terbuka: {}",
                    scenario.flag
                )
            } else {
                format!("Pas! Komponen '{part_id}' terpasang rapi di '{slot_label}'.")
            },
            scenario_completed: completed,
            unlocked_flag: if completed {
                Some(scenario.flag.clone())
            } else {
                None
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_all_four_3d_scenarios() {
        let mut engine = HardwareLabEngine::new();
        assert_eq!(engine.list_scenarios().len(), 4);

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
            let mut last = None;
            for (slot_id, part_id) in slots {
                let res = engine.install_part(&sc_id, &slot_id, &part_id);
                assert!(res.ok);
                last = Some(res);
            }
            let final_res = last.unwrap();
            assert!(final_res.scenario_completed);
            assert!(final_res.unlocked_flag.is_some());
        }
    }
}
