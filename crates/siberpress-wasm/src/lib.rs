//! WebAssembly (`wasm-bindgen`) entry point for **SiberPress v4.1 — Global Open-Source Bilingual Edition**.

use serde::Serialize;
use siberpress_sim::LabSession;
use siberpress_sim::network::CustomLabConfig;
use wasm_bindgen::prelude::*;

#[derive(Serialize)]
struct SimpleFeedback {
    ok: bool,
    message: String,
    xp_gained: u32,
}

#[wasm_bindgen]
pub struct WasmLabSession {
    inner: LabSession,
}

#[wasm_bindgen]
impl WasmLabSession {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            inner: LabSession::new(),
        }
    }

    pub fn get_state_json(&self) -> String {
        serde_json::to_string(&self.inner.ui_state()).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn set_language(&mut self, lang: &str) {
        self.inner.set_language(lang);
    }

    pub fn reset_hardware_scenario(&mut self, scenario_id: &str) {
        self.inner.reset_hardware_scenario(scenario_id);
    }

    pub fn exec_command_json(&mut self, line: &str) -> String {
        let out = self.inner.exec_command(line);
        serde_json::to_string(&out).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn autocomplete_commands_json(&self) -> String {
        serde_json::to_string(&self.inner.autocomplete_list()).unwrap_or_else(|_| "[]".to_string())
    }

    pub fn submit_flag_json(&mut self, flag: &str) -> String {
        let (ok, message, xp_gained) = self.inner.submit_flag(flag);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    pub fn answer_quiz_json(&mut self, quiz_id: &str, selected_index: usize) -> String {
        let (ok, message, xp_gained) = self.inner.answer_quiz(quiz_id, selected_index);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    pub fn answer_guided_question_json(&mut self, qid: &str, answer: &str) -> String {
        let (ok, message, xp_gained) = self.inner.answer_guided_question(qid, answer);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    pub fn complete_recap_json(&mut self, tier_num: u8, score_pct: u32) -> String {
        let (ok, message, xp_gained) = self.inner.complete_recap_bonus(tier_num, score_pct);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    pub fn install_hardware_part_json(
        &mut self,
        scenario_id: &str,
        slot_id: &str,
        part_id: &str,
    ) -> String {
        let res = self
            .inner
            .install_hardware_part(scenario_id, slot_id, part_id);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn power_on_hardware_json(&mut self, scenario_id: &str) -> String {
        let res = self.inner.power_on_hardware(scenario_id);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn launch_network_lab_json(&mut self, network_id: &str) -> String {
        match self.inner.launch_network_lab(network_id) {
            Ok(message) => serde_json::to_string(&SimpleFeedback {
                ok: true,
                message,
                xp_gained: 0,
            })
            .unwrap_or_else(|_| "{}".to_string()),
            Err(message) => serde_json::to_string(&SimpleFeedback {
                ok: false,
                message,
                xp_gained: 0,
            })
            .unwrap_or_else(|_| "{}".to_string()),
        }
    }

    pub fn run_agent_chat_json(&mut self, prompt: &str) -> String {
        let res = self.inner.run_agent_chat(prompt);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_dns_site_json(&mut self, rtype: &str, sub: &str, dom: &str) -> String {
        let res = self.inner.run_dns_site(rtype, sub, dom);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_http_site_json(
        &mut self,
        method: &str,
        path: &str,
        hk: &str,
        hv: &str,
        cookie: &str,
    ) -> String {
        let res = self.inner.run_http_site(method, path, hk, hv, cookie);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_lan_site_json(&mut self, mode: &str, broken: bool, target: &str) -> String {
        let res = self.inner.run_lan_site(mode, broken, target);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_forensics_site_json(&mut self, filename: &str) -> String {
        let res = self.inner.run_forensics_site(filename);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_crypto_site_json(&mut self, mode: &str, text: &str, shift: i32) -> String {
        let res = self.inner.run_crypto_site(mode, text, shift);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_mini_code_site_json(&mut self, lang: &str, code: &str) -> String {
        let res = self.inner.run_mini_code_site(lang, code);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn run_echo_tutor_json(
        &self,
        module_id: &str,
        persona: &str,
        user_prompt: &str,
        last_cmd: &str,
        last_out: &str,
    ) -> String {
        let res = self
            .inner
            .run_echo_tutor(module_id, persona, user_prompt, last_cmd, last_out);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn toggle_bookmark(&mut self, module_id: &str) -> bool {
        self.inner.toggle_bookmark(module_id)
    }

    pub fn mark_task_complete(&mut self, task_key: &str, date_str: &str) -> bool {
        self.inner.mark_task_complete(task_key, date_str)
    }

    pub fn record_activity(&mut self, date_str: &str) {
        self.inner.record_activity(date_str);
    }

    pub fn set_learner_name(&mut self, name: &str) {
        self.inner.set_learner_name(name);
    }

    pub fn get_mentor_advice_json(
        &self,
        module_id: &str,
        last_cmd: &str,
        last_out: &str,
    ) -> String {
        let res = self.inner.get_mentor_advice(module_id, last_cmd, last_out);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn apply_custom_lab_json(&mut self, config_json: &str) -> String {
        match serde_json::from_str::<CustomLabConfig>(config_json) {
            Ok(cfg) => match self.inner.apply_custom_lab(cfg) {
                Ok(message) => serde_json::to_string(&SimpleFeedback {
                    ok: true,
                    message,
                    xp_gained: 0,
                })
                .unwrap_or_else(|_| "{}".to_string()),
                Err(message) => serde_json::to_string(&SimpleFeedback {
                    ok: false,
                    message,
                    xp_gained: 0,
                })
                .unwrap_or_else(|_| "{}".to_string()),
            },
            Err(e) => serde_json::to_string(&SimpleFeedback {
                ok: false,
                message: format!("JSON Custom Lab tidak valid: {e}"),
                xp_gained: 0,
            })
            .unwrap_or_else(|_| "{}".to_string()),
        }
    }

    pub fn clear_custom_lab(&mut self) {
        self.inner.clear_custom_lab();
    }

    pub fn reset_lab(&mut self) {
        self.inner.reset_lab();
    }

    pub fn reset_progress_all(&mut self) {
        self.inner.reset_progress_all();
    }

    pub fn export_progress_json(&self) -> String {
        serde_json::to_string_pretty(&self.inner.progress).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn import_progress_json(&mut self, json_str: &str) -> String {
        let is_en = self.inner.is_en();
        match self.inner.import_progress_json(json_str) {
            Ok(_) => serde_json::to_string(&SimpleFeedback {
                ok: true,
                message: if is_en {
                    "Progress imported successfully!".to_string()
                } else {
                    "Progres berhasil dimuat kembali!".to_string()
                },
                xp_gained: 0,
            })
            .unwrap_or_else(|_| "{}".to_string()),
            Err(message) => serde_json::to_string(&SimpleFeedback {
                ok: false,
                message,
                xp_gained: 0,
            })
            .unwrap_or_else(|_| "{}".to_string()),
        }
    }
}

impl Default for WasmLabSession {
    fn default() -> Self {
        Self::new()
    }
}
