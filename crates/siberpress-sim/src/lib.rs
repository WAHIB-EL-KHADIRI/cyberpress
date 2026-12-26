//! Pure-Rust interactive simulation engine for **SiberPress**.
//! Compiles cleanly to native targets (for fast `cargo test`) and to `wasm32-unknown-unknown`.

pub mod curriculum;
pub mod fs;
pub mod hardware3d;
pub mod network;
pub mod shell;

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::curriculum::{LearningModule, default_modules};
use crate::fs::VirtualFs;
use crate::hardware3d::{HardwareLabEngine, HardwareScenario, SlotValidationResult};
use crate::network::{NetworkSnapshot, VirtualNetwork};
use crate::shell::{CommandOutput, execute_line};

/// Exportable user progress snapshot (stored locally as JSON; zero login required in MVP v0.1).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ProgressSnapshot {
    pub xp: u32,
    pub solved_flags: BTreeSet<String>,
    pub solved_quizzes: BTreeSet<String>,
}

/// Complete state payload synced from Rust WASM to the TypeScript UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UiStateSnapshot {
    pub cwd: String,
    pub progress: ProgressSnapshot,
    pub network: NetworkSnapshot,
    pub modules: Vec<LearningModule>,
    pub hardware_scenarios: Vec<HardwareScenario>,
}

/// Complete lab session managing virtual Linux FS, simulated TCP/UDP network,
/// hardware assembly validator, and student XP/Flag progress.
#[derive(Debug, Clone)]
pub struct LabSession {
    pub fs: VirtualFs,
    pub network: VirtualNetwork,
    pub hardware: HardwareLabEngine,
    pub modules: Vec<LearningModule>,
    pub progress: ProgressSnapshot,
}

impl Default for LabSession {
    fn default() -> Self {
        Self::new()
    }
}

impl LabSession {
    pub fn new() -> Self {
        Self {
            fs: VirtualFs::new(),
            network: VirtualNetwork::new(),
            hardware: HardwareLabEngine::new(),
            modules: default_modules(),
            progress: ProgressSnapshot::default(),
        }
    }

    pub fn exec_command(&mut self, line: &str) -> CommandOutput {
        execute_line(self, line)
    }

    /// Reset network, filesystem, and hardware slots to initial state while preserving XP/Flags.
    pub fn reset_lab(&mut self) {
        self.fs = VirtualFs::new();
        self.network = VirtualNetwork::new();
        self.hardware = HardwareLabEngine::new();
    }

    /// Verify a student-submitted `FLAG{...}` against curriculum and hardware missions.
    pub fn submit_flag(&mut self, raw_flag: &str) -> (bool, String, u32) {
        let candidate = raw_flag.trim();
        for module in &self.modules {
            for mission in &module.flags {
                if mission.expected_flag == candidate {
                    if self.progress.solved_flags.insert(mission.id.clone()) {
                        self.progress.xp += mission.xp;
                        return (
                            true,
                            format!(
                                "BENAR! Misi '{}' selesai (+{} XP). Total XP: {}",
                                mission.title, mission.xp, self.progress.xp
                            ),
                            mission.xp,
                        );
                    }
                    return (
                        true,
                        format!(
                            "Flag '{}' sudah pernah kamu selesaikan sebelumnya!",
                            mission.title
                        ),
                        0,
                    );
                }
            }
        }

        for sc in self.hardware.list_scenarios() {
            if sc.flag == candidate {
                if self.progress.solved_flags.insert(sc.id.clone()) {
                    self.progress.xp += 100;
                    return (
                        true,
                        format!(
                            "BENAR! Skenario '{}' selesai (+100 XP). Total XP: {}",
                            sc.title, self.progress.xp
                        ),
                        100,
                    );
                }
                return (
                    true,
                    format!("Flag '{}' sudah tercatat selesai.", sc.title),
                    0,
                );
            }
        }

        (
            false,
            "Flag belum cocok. Cek kembali petunjuk atau output terminal lab!".to_string(),
            0,
        )
    }

    /// Check a multiple-choice quiz answer and award +25 XP on first correct response.
    pub fn answer_quiz(&mut self, quiz_id: &str, selected_index: usize) -> (bool, String, u32) {
        for module in &self.modules {
            for q in &module.quizzes {
                if q.id == quiz_id {
                    if selected_index == q.correct_index {
                        let xp = if self.progress.solved_quizzes.insert(q.id.clone()) {
                            self.progress.xp += 25;
                            25
                        } else {
                            0
                        };
                        return (true, q.explanation.clone(), xp);
                    }
                    return (
                        false,
                        "Belum tepat — coba baca kembali analogi singkat di atas dan pilih lagi!"
                            .to_string(),
                        0,
                    );
                }
            }
        }
        (false, format!("Kuis tidak ditemukan: {quiz_id}"), 0)
    }

    pub fn install_hardware_part(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
    ) -> SlotValidationResult {
        let res = self.hardware.install_part(scenario_id, slot_id, part_id);
        if let Some(flag) = &res.unlocked_flag {
            let _ = self.submit_flag(flag);
        }
        res
    }

    pub fn import_progress_json(&mut self, json_str: &str) -> Result<ProgressSnapshot, String> {
        let parsed: ProgressSnapshot =
            serde_json::from_str(json_str).map_err(|e| format!("JSON progres tidak valid: {e}"))?;
        self.progress = parsed.clone();
        Ok(parsed)
    }

    pub fn ui_state(&self) -> UiStateSnapshot {
        UiStateSnapshot {
            cwd: self.fs.cwd().to_string(),
            progress: self.progress.clone(),
            network: self.network.snapshot(),
            modules: self.modules.clone(),
            hardware_scenarios: self.hardware.list_scenarios(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn full_red_and_blue_team_modul_2_walkthrough() {
        let mut lab = LabSession::new();

        // Red Team: port 22 blocked, port 2220 open with Flag
        let blocked = lab.exec_command("nc 10.10.2.50 22");
        assert!(blocked.stdout.contains("BLOCKED"));
        assert_eq!(blocked.packets.len(), 1);
        assert_eq!(blocked.packets[0].status, network::PacketStatus::Blocked);

        let open = lab.exec_command("nc 10.10.2.50 2220");
        assert!(open.stdout.contains("FLAG{PORT_2220_TCP_TERBUKA}"));
        let sub_red = lab.exec_command("submit FLAG{PORT_2220_TCP_TERBUKA}");
        assert_eq!(sub_red.xp_gained, 150);

        // Blue Team: allow 80/tcp, deny 23/tcp, verify with curl
        lab.exec_command("ufw allow 80/tcp && ufw deny 23/tcp");
        let curl_ok = lab.exec_command("curl http://10.10.2.50:80");
        assert!(curl_ok.stdout.contains("FLAG{BLUE_TEAM_FIREWALL_AMAN}"));
        let sub_blue = lab.exec_command("submit FLAG{BLUE_TEAM_FIREWALL_AMAN}");
        assert_eq!(sub_blue.xp_gained, 200);
        assert_eq!(lab.progress.xp, 350);
    }

    #[test]
    fn modul_1_dns_and_shared_ip_review() {
        let mut lab = LabSession::new();
        let dns = lab.exec_command("nslookup lab.siberpress.id");
        assert!(dns.stdout.contains("104.21.40.10"));

        let direct = lab.exec_command("curl http://104.21.40.10");
        assert!(direct.stdout.contains("1003"));

        let host_ok = lab.exec_command("curl http://lab.siberpress.id");
        assert!(host_ok.stdout.contains("FLAG{DNS_HOST_HEADER_PAHAM}"));
    }
}
