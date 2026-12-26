use serde::Serialize;
use siberpress_sim::LabSession;
use wasm_bindgen::prelude::*;

#[derive(Serialize)]
struct SimpleFeedback {
    ok: bool,
    message: String,
    xp_gained: u32,
}

/// WebAssembly handle exposed to the browser UI (`web/src/wasm-bridge.ts`).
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

    /// Return the full UI snapshot (curriculum, network state, hardware scenarios, XP/Flags) as JSON.
    pub fn get_state_json(&self) -> String {
        serde_json::to_string(&self.inner.ui_state()).unwrap_or_else(|_| "{}".to_string())
    }

    /// Execute a virtual shell command and return `CommandOutput` as JSON.
    pub fn exec_command_json(&mut self, line: &str) -> String {
        let out = self.inner.exec_command(line);
        serde_json::to_string(&out).unwrap_or_else(|_| "{}".to_string())
    }

    /// Verify a submitted flag string and return JSON feedback.
    pub fn submit_flag_json(&mut self, flag: &str) -> String {
        let (ok, message, xp_gained) = self.inner.submit_flag(flag);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    /// Validate a multiple-choice quiz answer and return JSON feedback.
    pub fn answer_quiz_json(&mut self, quiz_id: &str, selected_index: usize) -> String {
        let (ok, message, xp_gained) = self.inner.answer_quiz(quiz_id, selected_index);
        serde_json::to_string(&SimpleFeedback {
            ok,
            message,
            xp_gained,
        })
        .unwrap_or_else(|_| "{}".to_string())
    }

    /// Validate installing a hardware/network part into a slot and return JSON result.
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

    /// Reset virtual filesystem, firewall rules, and hardware slots without wiping XP/Flags.
    pub fn reset_lab(&mut self) {
        self.inner.reset_lab();
    }

    /// Export student progress as formatted JSON string.
    pub fn export_progress_json(&self) -> String {
        serde_json::to_string_pretty(&self.inner.progress).unwrap_or_else(|_| "{}".to_string())
    }

    /// Import previously exported progress JSON string.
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
