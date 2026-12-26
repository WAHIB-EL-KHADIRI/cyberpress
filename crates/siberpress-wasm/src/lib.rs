//! WebAssembly (`wasm-bindgen`) entry point for **SiberPress v1.0**.
//! Exposes a single JSON-bridged `WasmLabSession` to TypeScript, xterm.js, and Three.js.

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

    pub fn export_progress_json(&self) -> String {
        serde_json::to_string_pretty(&self.inner.progress).unwrap_or_else(|_| "{}".to_string())
    }

    pub fn import_progress_json(&mut self, json_str: &str) -> String {
        match self.inner.import_progress_json(json_str) {
            Ok(_) => serde_json::to_string(&SimpleFeedback {
                ok: true,
                message: "Progres berhasil dimuat kembali!".to_string(),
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
