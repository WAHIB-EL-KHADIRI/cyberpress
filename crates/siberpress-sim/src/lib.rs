//! Pure-Rust interactive simulation engine for **SiberPress v2.0**.
//! Compiles cleanly to native targets (`cargo test`) and to `wasm32-unknown-unknown`.

pub mod curriculum;
pub mod curriculum_t1_t3;
pub mod curriculum_t4_t6;
pub mod fs;
pub mod hardware3d;
pub mod labs;
pub mod mentor;
pub mod network;
pub mod shell;

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::curriculum::{LearningModule, default_modules};
use crate::fs::VirtualFs;
use crate::hardware3d::{HardwareLabEngine, HardwareScenario, SlotValidationResult};
use crate::labs::LabSubsystems;
use crate::mentor::{
    BadgeInfo, GlossaryEntry, MentorResponse, compute_badges, default_glossary, mentor_advice,
};
use crate::network::{CustomLabConfig, NetworkSnapshot, VirtualNetwork};
use crate::shell::{CommandOutput, autocomplete_commands, execute_line};

fn default_learner_name() -> String {
    "Wwerss".to_string()
}

/// Exportable & auto-saved user progress snapshot (backward-compatible with v1.0 JSON).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProgressSnapshot {
    #[serde(default)]
    pub xp: u32,
    #[serde(default)]
    pub solved_flags: BTreeSet<String>,
    #[serde(default)]
    pub solved_quizzes: BTreeSet<String>,
    #[serde(default)]
    pub completed_tasks: BTreeSet<String>,
    #[serde(default)]
    pub bookmarked_modules: BTreeSet<String>,
    #[serde(default)]
    pub activity_dates: BTreeMap<String, u32>,
    #[serde(default = "default_learner_name")]
    pub learner_name: String,
}

impl Default for ProgressSnapshot {
    fn default() -> Self {
        Self {
            xp: 0,
            solved_flags: BTreeSet::new(),
            solved_quizzes: BTreeSet::new(),
            completed_tasks: BTreeSet::new(),
            bookmarked_modules: BTreeSet::new(),
            activity_dates: BTreeMap::new(),
            learner_name: default_learner_name(),
        }
    }
}

/// Complete state payload synced from Rust WASM to the TypeScript UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UiStateSnapshot {
    pub cwd: String,
    pub progress: ProgressSnapshot,
    pub network: NetworkSnapshot,
    pub modules: Vec<LearningModule>,
    pub hardware_scenarios: Vec<HardwareScenario>,
    pub glossary: Vec<GlossaryEntry>,
    pub badges: Vec<BadgeInfo>,
}

/// Complete lab session managing virtual Linux FS, simulated TCP/UDP network,
/// domain labs, Cold Boot 3D hardware validator, Mentor & XP/Flags.
#[derive(Debug, Clone)]
pub struct LabSession {
    pub fs: VirtualFs,
    pub network: VirtualNetwork,
    pub hardware: HardwareLabEngine,
    pub labs: LabSubsystems,
    pub modules: Vec<LearningModule>,
    pub glossary: Vec<GlossaryEntry>,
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
            glossary: default_glossary(),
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

    pub fn reset_progress_all(&mut self) {
        let name = self.progress.learner_name.clone();
        self.progress = ProgressSnapshot {
            learner_name: name,
            ..ProgressSnapshot::default()
        };
    }

    pub fn apply_custom_lab(&mut self, cfg: CustomLabConfig) -> Result<String, String> {
        self.network.apply_custom_lab(cfg)
    }

    pub fn clear_custom_lab(&mut self) {
        self.network.clear_custom_lab();
    }

    pub fn toggle_bookmark(&mut self, module_id: &str) -> bool {
        if self.progress.bookmarked_modules.contains(module_id) {
            self.progress.bookmarked_modules.remove(module_id);
            false
        } else {
            self.progress
                .bookmarked_modules
                .insert(module_id.to_string());
            true
        }
    }

    pub fn mark_task_complete(&mut self, task_key: &str, date_str: &str) -> bool {
        self.record_activity(date_str);
        self.progress.completed_tasks.insert(task_key.to_string())
    }

    pub fn record_activity(&mut self, date_str: &str) {
        let trimmed = date_str.trim();
        if trimmed.len() == 10 {
            let entry = self
                .progress
                .activity_dates
                .entry(trimmed.to_string())
                .or_insert(0);
            *entry = entry.saturating_add(1);
        }
    }

    pub fn set_learner_name(&mut self, name: &str) {
        let clean = name.trim();
        if !clean.is_empty() {
            self.progress.learner_name = clean.chars().take(40).collect();
        }
    }

    pub fn get_mentor_advice(
        &self,
        module_id: &str,
        last_cmd: &str,
        last_out: &str,
    ) -> MentorResponse {
        mentor_advice(
            &self.modules,
            &self.progress.solved_flags,
            module_id,
            last_cmd,
            last_out,
        )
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
                "Flag '{candidate}' belum cocok. Cek pola format `FLAG{{...}}`, buka Progressive Hints, atau tanya Mentor!"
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
        self.hardware.install_part(scenario_id, slot_id, part_id)
    }

    pub fn power_on_hardware(&mut self, scenario_id: &str) -> SlotValidationResult {
        let res = self.hardware.power_on(scenario_id);
        if let Some(flag) = &res.unlocked_flag {
            let _ = self.submit_flag(flag);
        }
        res
    }

    pub fn ui_state(&self) -> UiStateSnapshot {
        let badges = compute_badges(&self.modules, &self.progress);
        UiStateSnapshot {
            cwd: self.fs.cwd.clone(),
            progress: self.progress.clone(),
            network: self.network.snapshot(),
            modules: self.modules.clone(),
            hardware_scenarios: self.hardware.list_scenarios().to_vec(),
            glossary: self.glossary.clone(),
            badges,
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

        // Verify key walkthroughs across all 6 tiers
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

        // Check Mentor, Badges, Bookmarks, and v1.0 JSON backward compatibility
        let advice = s.get_mentor_advice("modul-2", "nc 10.10.2.50 22", "[FILTERED/BLOCKED]");
        assert_eq!(advice.suggested_command.as_deref(), Some("scan 10.10.2.50"));
        assert!(s.ui_state().badges.iter().all(|b| b.unlocked));
        assert!(s.toggle_bookmark("modul-2"));
        assert!(
            s.import_progress_json(r#"{"xp":25,"solved_flags":[],"solved_quizzes":["q16-1"]}"#)
                .is_ok()
        );
    }
}
