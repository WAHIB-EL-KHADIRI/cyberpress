//! Complete 21-module Indonesian curriculum (Modul 0 through Modul 20 across Tiers 1-6).

use serde::{Deserialize, Serialize};

use crate::curriculum_t1_t3::modules_tiers_1_to_3;
use crate::curriculum_t4_t6::modules_tiers_4_to_6;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuizQuestion {
    pub id: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub correct_index: usize,
    pub explanation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FlagMission {
    pub id: String,
    pub title: String,
    pub team: String,
    pub xp: u32,
    pub description: String,
    #[serde(skip_serializing)]
    pub expected_flag: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LearningModule {
    pub id: String,
    pub number: u8,
    pub tier_num: u8,
    pub tier: String,
    pub title: String,
    pub subtitle: String,
    pub mode_tags: Vec<String>,
    pub analogy_md: String,
    pub experiments: Vec<String>,
    pub hints: Vec<String>,
    pub quizzes: Vec<QuizQuestion>,
    pub flags: Vec<FlagMission>,
}

pub fn default_modules() -> Vec<LearningModule> {
    let mut all = modules_tiers_1_to_3();
    all.extend(modules_tiers_4_to_6());
    all
}
