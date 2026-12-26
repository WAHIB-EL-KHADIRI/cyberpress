//! Pure-Rust interactive simulation engine for **SiberPress v1.0**.
//! Compiles cleanly to native targets (for fast `cargo test`) and to `wasm32-unknown-unknown`.

pub mod curriculum;
pub mod curriculum_t1_t3;
pub mod curriculum_t4_t6;
pub mod fs;
pub mod hardware3d;
pub mod labs;
pub mod network;
pub mod shell;

use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};

use crate::curriculum::{LearningModule, default_modules};
use crate::fs::VirtualFs;
use crate::hardware3d::{HardwareLabEngine, HardwareScenario, SlotValidationResult};
use crate::labs::LabSubsystems;
use crate::network::{CustomLabConfig, NetworkSnapshot, VirtualNetwork};
use crate::shell::{CommandOutput, autocomplete_commands, execute_line};

/// Exportable & auto-saved user progress snapshot.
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
/// domain labs (Git/Python/Rust/SQL/Crypto/OWASP/Docker), 3D hardware validator, and XP/Flags.
#[derive(Debug, Clone)]
pub struct LabSession {
    pub fs: VirtualFs,
    pub network: VirtualNetwork,
    pub hardware: HardwareLabEngine,
    pub labs: LabSubsystems,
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
            labs: LabSubsystems::default(),
            modules: default_modules(),
            progress: ProgressSnapshot::default(),
        }
    }

    pub fn exec_command(&mut self, line: &str) -> CommandOutput {
        execute_line(self, line)
    }

    pub fn autocomplete_list(&self) -> Vec<&'static str> {
        autocomplete_commands()
    }

    /// Reset network, filesystem, domain labs, and 3D hardware slots while preserving XP/Flags.
    pub fn reset_lab(&mut self) {
        self.fs = VirtualFs::new();
        self.network = VirtualNetwork::new();
        self.hardware = HardwareLabEngine::new();
        self.labs = LabSubsystems::default();
    }

    pub fn apply_custom_lab(&mut self, cfg: CustomLabConfig) -> Result<String, String> {
        self.network.apply_custom_lab(cfg)
    }

    pub fn clear_custom_lab(&mut self) {
        self.network.clear_custom_lab();
    }

    /// Verify a student-submitted `FLAG{...}` against curriculum, 3D hardware, and active Custom Lab.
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

        if let Some(custom) = &self.network.custom_lab
            && custom.flag.trim() == candidate
        {
            let id = format!("custom-{}", custom.title.to_lowercase().replace(' ', "-"));
            let title = custom.title.clone();
            if self.progress.solved_flags.insert(id) {
                self.progress.xp += 100;
                return (
                    true,
                    format!(
                        "MANTAP! Custom Lab '{}' selesai (+100 XP). Total XP: {}",
                        title, self.progress.xp
                    ),
                    100,
                );
            }
            return (
                true,
                format!("Custom Lab '{title}' sudah pernah kamu selesaikan!"),
                0,
            );
        }

        (
            false,
            format!(
                "Flag '{candidate}' belum cocok. Cek petunjuk bertingkat (Hints) atau jalankan eksperimen modul ini!"
            ),
            0,
        )
    }

    pub fn answer_quiz(&mut self, quiz_id: &str, selected_index: usize) -> (bool, String, u32) {
        for module in &self.modules {
            for q in &module.quizzes {
                if q.id == quiz_id {
                    if selected_index == q.correct_index {
                        let gained = if self.progress.solved_quizzes.insert(q.id.clone()) {
                            self.progress.xp += 25;
                            25
                        } else {
                            0
                        };
                        return (true, format!("Benar! {}", q.explanation), gained);
                    }
                    return (
                        false,
                        format!("Belum tepat — coba baca lagi analoginya! {}", q.explanation),
                        0,
                    );
                }
            }
        }
        (false, format!("Kuis '{quiz_id}' tidak ditemukan."), 0)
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

    pub fn ui_state(&self) -> UiStateSnapshot {
        UiStateSnapshot {
            cwd: self.fs.cwd.clone(),
            progress: self.progress.clone(),
            network: self.network.snapshot(),
            modules: self.modules.clone(),
            hardware_scenarios: self.hardware.list_scenarios().to_vec(),
        }
    }

    pub fn import_progress_json(&mut self, json_str: &str) -> Result<(), String> {
        let parsed: ProgressSnapshot =
            serde_json::from_str(json_str).map_err(|e| format!("Format JSON tidak valid: {e}"))?;
        self.progress = parsed;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn curriculum_has_all_21_modules_and_every_flag_is_solvable() {
        let mut s = LabSession::new();
        assert_eq!(s.modules.len(), 21);
        for (idx, m) in s.modules.iter().enumerate() {
            assert_eq!(m.number as usize, idx);
            assert!(!m.quizzes.is_empty(), "Modul {idx} harus punya kuis");
            assert!(!m.flags.is_empty(), "Modul {idx} harus punya misi flag");
            assert!(!m.hints.is_empty(), "Modul {idx} harus punya hints");
        }

        // Verify key walkthroughs across all 6 tiers!
        assert!(
            s.exec_command("cat /proc/cpuinfo")
                .stdout
                .contains("FLAG{CPU_RAM_STACK_HEAP}")
        );
        assert!(
            s.exec_command("curl http://lab.siberpress.id")
                .stdout
                .contains("FLAG{DNS_HOST_HEADER_PAHAM}")
        );
        assert!(
            s.exec_command("nc 10.10.2.50 2220")
                .stdout
                .contains("FLAG{PORT_2220_TCP_TERBUKA}")
        );
        assert!(
            s.exec_command("ufw deny 23/tcp && ufw allow 80/tcp && curl http://srv-app.local")
                .stdout
                .contains("FLAG{BLUE_TEAM_FIREWALL_AMAN}")
        );
        assert!(
            s.exec_command("ws connect ws://srv-app.local:8080/live")
                .stdout
                .contains("FLAG{HTTP_TLS_WEBSOCKET_LIVE}")
        );
        assert!(
            s.exec_command("inspect devtools wasm")
                .stdout
                .contains("FLAG{DEVTOOLS_INSPECTOR_PRO}")
        );
        assert!(
            s.exec_command("cat /home/student/.secret_note | grep FLAG")
                .stdout
                .contains("FLAG{LINUX_SHELL_PIPE_MASTER}")
        );
        assert!(
            s.exec_command("tcpdump -i eth0")
                .stdout
                .contains("FLAG{PACKET_ANALYSIS_WIRESHARK}")
        );
        assert!(
            s.exec_command("git checkout -b feat/m7 && git add . && git commit -m \"ci\"")
                .stdout
                .contains("FLAG{GIT_BRANCH_CI_PRO}")
        );
        assert!(
            s.exec_command("python3 scripts/audit.py")
                .stdout
                .contains("FLAG{PYTHON_LOG_AUTOMATION}")
        );
        assert!(
            s.exec_command("inspect frontend split-view")
                .stdout
                .contains("FLAG{FRONTEND_SPLITVIEW_JSON}")
        );
        assert!(
            s.exec_command("ws ping")
                .stdout
                .contains("FLAG{XTERM_TOPOLOGY_REALTIME}")
        );
        assert!(
            s.exec_command("cargo test")
                .stdout
                .contains("FLAG{RUST_CARGO_BASICS_PASS}")
        );
        assert!(
            s.exec_command("cargo check --fix-borrow")
                .stdout
                .contains("FLAG{RUST_OWNERSHIP_TOKIO_MASTER}")
        );
        assert!(
            s.exec_command("wasm-pack build --target web")
                .stdout
                .contains("FLAG{RUST_WASM_ZERO_SERVER_COST}")
        );
        assert!(
            s.exec_command("sql EXPLAIN PREPARED")
                .stdout
                .contains("FLAG{AXUM_SQLX_ARGON2_BACKEND}")
        );
        assert!(
            s.exec_command("hash sha256 siberpress")
                .stdout
                .contains("FLAG{KRIPTO_SHA256_RECON_LEGAL}")
        );
        assert!(
            s.exec_command("sqli-test && xss-test")
                .stdout
                .contains("FLAG{OWASP_RED_TEAM_AUDIT}")
        );
        assert!(
            s.exec_command("patch sqli && patch xss && patch idor")
                .stdout
                .contains("FLAG{OWASP_BLUE_TEAM_PATCHED}")
        );
        assert!(
            s.exec_command("kill 1337 && ufw deny out 3333/tcp && docker-audit --fix")
                .stdout
                .contains("FLAG{LINUX_DOCKER_HARDENED}")
        );
        assert!(
            s.exec_command("local-runner check")
                .stdout
                .contains("FLAG{CUSTOM_LAB_LOCAL_RUNNER}")
        );
        assert!(
            s.exec_command("deploy-check tls && deploy-check backup && deploy-check hints")
                .stdout
                .contains("FLAG{SIBERPRESS_V1_PRODUKSI}")
        );

        // Submit all expected curriculum flags and verify XP accumulates cleanly
        let all_flags: Vec<String> = s
            .modules
            .iter()
            .flat_map(|m| m.flags.iter().map(|f| f.expected_flag.clone()))
            .collect();
        for flag in &all_flags {
            let (ok, _, xp) = s.submit_flag(flag);
            assert!(ok, "Flag {flag} harus diterima");
            assert!(xp > 0, "Flag {flag} harus memberi XP");
        }
        assert_eq!(s.progress.solved_flags.len(), all_flags.len());
    }
}
