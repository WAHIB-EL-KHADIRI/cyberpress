use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// Configurable hardware/network assembly scenario (ready to drive 2D blueprint or Three.js 3D slots).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareScenario {
    pub id: String,
    pub title: String,
    pub subtitle: String,
    pub flag: String,
    pub slots: Vec<HardwareSlot>,
    pub parts: Vec<HardwarePart>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareSlot {
    pub id: String,
    pub label: String,
    pub expected_part: String,
    pub hint: String,
    pub installed_part: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwarePart {
    pub id: String,
    pub label: String,
    pub category: String,
    pub analogy: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SlotValidationResult {
    pub ok: bool,
    pub message: String,
    pub scenario_completed: bool,
    pub unlocked_flag: Option<String>,
}

/// Pure-Rust rule validator for PC hardware and office network assembly scenarios.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareLabEngine {
    scenarios: BTreeMap<String, HardwareScenario>,
}

impl Default for HardwareLabEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl HardwareLabEngine {
    pub fn new() -> Self {
        let mut scenarios = BTreeMap::new();

        scenarios.insert(
            "pc-desktop".into(),
            HardwareScenario {
                id: "pc-desktop".into(),
                title: "Lab Rakit PC & Memori (Modul 0)".into(),
                subtitle: "Pasang komponen inti ke slot motherboard agar komputer bisa boot."
                    .into(),
                flag: "FLAG{HARDWARE_PC_MENYALA}".into(),
                slots: vec![
                    HardwareSlot {
                        id: "socket-cpu".into(),
                        label: "Socket AM5 (Processor)".into(),
                        expected_part: "cpu".into(),
                        hint: "Tempat 'koki' yang mengeksekusi semua instruksi program.".into(),
                        installed_part: None,
                    },
                    HardwareSlot {
                        id: "dimm-ram".into(),
                        label: "Slot DIMM DDR5".into(),
                        expected_part: "ram".into(),
                        hint: "Meja kerja cepat sementara (Stack & Heap hidup di sini).".into(),
                        installed_part: None,
                    },
                    HardwareSlot {
                        id: "m2-nvme".into(),
                        label: "Slot M.2 NVMe".into(),
                        expected_part: "ssd".into(),
                        hint: "Gudang penyimpanan permanen (tetap ada walau listrik mati).".into(),
                        installed_part: None,
                    },
                    HardwareSlot {
                        id: "atx-power".into(),
                        label: "Konektor ATX 24-Pin".into(),
                        expected_part: "psu".into(),
                        hint: "Sumber daya listrik stabil untuk seluruh komponen.".into(),
                        installed_part: None,
                    },
                ],
                parts: vec![
                    HardwarePart {
                        id: "cpu".into(),
                        label: "CPU Ryzen 7".into(),
                        category: "Compute".into(),
                        analogy: "Koki dapur: menghitung dan menjalankan instruksi.".into(),
                    },
                    HardwarePart {
                        id: "ram".into(),
                        label: "RAM 16GB DDR5".into(),
                        category: "Memory".into(),
                        analogy: "Meja dapur super cepat, kosong saat komputer mati.".into(),
                    },
                    HardwarePart {
                        id: "ssd".into(),
                        label: "NVMe SSD 512GB".into(),
                        category: "Storage".into(),
                        analogy: "Kulkas/gudang penyimpanan data permanen.".into(),
                    },
                    HardwarePart {
                        id: "psu".into(),
                        label: "PSU 650W Gold".into(),
                        category: "Power".into(),
                        analogy: "Panel listrik utama yang menyalakan seluruh dapur.".into(),
                    },
                ],
            },
        );

        scenarios.insert(
            "office-net".into(),
            HardwareScenario {
                id: "office-net".into(),
                title: label_fallback_title(),
                subtitle: "Susun jalur kabel dari internet hingga server lab kantor secara benar."
                    .into(),
                flag: "FLAG{TOPOLOGI_KANTOR_TERHUBUNG}".into(),
                slots: vec![
                    HardwareSlot {
                        id: "wan-edge".into(),
                        label: "Gerbang Internet (WAN)".into(),
                        expected_part: "router-fw".into(),
                        hint: "Perangkat pertama dari ISP yang menyaring paket (Firewall + NAT)."
                            .into(),
                        installed_part: None,
                    },
                    HardwareSlot {
                        id: "lan-core".into(),
                        label: "Distribusi Kabel LAN".into(),
                        expected_part: "switch".into(),
                        hint: "Membagi koneksi lokal ke banyak komputer/server di dalam ruangan."
                            .into(),
                        installed_part: None,
                    },
                    HardwareSlot {
                        id: "dmz-rack".into(),
                        label: "Rack Server Aplikasi".into(),
                        expected_part: "linux-srv".into(),
                        hint: "Mesin Linux yang menjalankan layanan port 80/443/2220.".into(),
                        installed_part: None,
                    },
                ],
                parts: vec![
                    HardwarePart {
                        id: "router-fw".into(),
                        label: "Router & Firewall".into(),
                        category: "Edge".into(),
                        analogy: "Pos satpam + gerbang utama gedung.".into(),
                    },
                    HardwarePart {
                        id: "switch".into(),
                        label: "Switch 8-Port Gigabit".into(),
                        category: "LAN".into(),
                        analogy: "Koridor pembagi pintu antar ruangan di satu lantai.".into(),
                    },
                    HardwarePart {
                        id: "linux-srv".into(),
                        label: "Server Linux 1U".into(),
                        category: "Compute".into(),
                        analogy: "Ruang layanan tempat website & API bekerja 24/7.".into(),
                    },
                ],
            },
        );

        Self { scenarios }
    }

    pub fn list_scenarios(&self) -> Vec<HardwareScenario> {
        self.scenarios.values().cloned().collect()
    }

    pub fn install_part(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
    ) -> SlotValidationResult {
        let Some(scenario) = self.scenarios.get_mut(scenario_id) else {
            return SlotValidationResult {
                ok: false,
                message: format!("Skenario hardware tidak dikenal: {scenario_id}"),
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
                    "Tidak cocok! Slot '{}' bukan untuk komponen '{part_id}'. Petunjuk: {}",
                    slot.label, slot.hint
                ),
                scenario_completed: false,
                unlocked_flag: None,
            };
        }

        slot.installed_part = Some(part_id.to_string());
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
                format!(
                    "Pas! Komponen '{part_id}' terpasang rapi di '{}'.",
                    slot.label
                )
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

fn label_fallback_title() -> String {
    "Lab Rakit Jaringan Kantor (Modul 2 / 11 Preview)".into()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_hardware_slots_and_unlocks_flag() {
        let mut engine = HardwareLabEngine::new();
        let bad = engine.install_part("pc-desktop", "socket-cpu", "ram");
        assert!(!bad.ok);

        assert!(engine.install_part("pc-desktop", "socket-cpu", "cpu").ok);
        assert!(engine.install_part("pc-desktop", "dimm-ram", "ram").ok);
        assert!(engine.install_part("pc-desktop", "m2-nvme", "ssd").ok);
        let done = engine.install_part("pc-desktop", "atx-power", "psu");
        assert!(done.ok);
        assert!(done.scenario_completed);
        assert_eq!(
            done.unlocked_flag.as_deref(),
            Some("FLAG{HARDWARE_PC_MENYALA}")
        );
    }
}
