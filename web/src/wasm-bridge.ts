import initWasm, { WasmLabSession } from "./wasm-pkg/siberpress_wasm.js";
import type {
  CommandOutput,
  CustomLabConfig,
  SimpleFeedback,
  SlotValidationResult,
  UiStateSnapshot
} from "./types";

export class LabBridge {
  private session: WasmLabSession;

  private constructor(session: WasmLabSession) {
    this.session = session;
  }

  static async create(): Promise<LabBridge> {
    await initWasm();
    return new LabBridge(new WasmLabSession());
  }

  getState(): UiStateSnapshot {
    return JSON.parse(this.session.get_state_json()) as UiStateSnapshot;
  }

  execCommand(line: string): CommandOutput {
    return JSON.parse(this.session.exec_command_json(line)) as CommandOutput;
  }

  autocompleteCommands(): string[] {
    return JSON.parse(this.session.autocomplete_commands_json()) as string[];
  }

  submitFlag(flag: string): SimpleFeedback {
    return JSON.parse(this.session.submit_flag_json(flag)) as SimpleFeedback;
  }

  answerQuiz(quizId: string, selectedIndex: number): SimpleFeedback {
    return JSON.parse(this.session.answer_quiz_json(quizId, selectedIndex)) as SimpleFeedback;
  }

  installHardwarePart(
    scenarioId: string,
    slotId: string,
    partId: string
  ): SlotValidationResult {
    return JSON.parse(
      this.session.install_hardware_part_json(scenarioId, slotId, partId)
    ) as SlotValidationResult;
  }

  applyCustomLab(cfg: CustomLabConfig): SimpleFeedback {
    return JSON.parse(this.session.apply_custom_lab_json(JSON.stringify(cfg))) as SimpleFeedback;
  }

  clearCustomLab(): void {
    this.session.clear_custom_lab();
  }

  resetLab(): void {
    this.session.reset_lab();
  }

  exportProgress(): string {
    return this.session.export_progress_json();
  }

  importProgress(json: string): SimpleFeedback {
    return JSON.parse(this.session.import_progress_json(json)) as SimpleFeedback;
  }
}
