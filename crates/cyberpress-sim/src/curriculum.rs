//! Complete 21-module Indonesian curriculum (Modul 0 through Modul 20 across Tiers 1-6).

use serde::ser::SerializeStruct;
use serde::{Deserialize, Serialize, Serializer};

use crate::curriculum_t1_t3::modules_tiers_1_to_3;
use crate::curriculum_t4_t6::modules_tiers_4_to_6;
use crate::mentor::mask_flag_pattern;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuizQuestion {
    pub id: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub correct_index: usize,
    pub explanation: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct FlagMission {
    pub id: String,
    pub title: String,
    pub team: String,
    pub xp: u32,
    pub description: String,
    pub expected_flag: String,
}

/// Custom serializer emits `flag_pattern` (`FLAG{****_****}`) while keeping `expected_flag` private.
impl Serialize for FlagMission {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut s = serializer.serialize_struct("FlagMission", 6)?;
        s.serialize_field("id", &self.id)?;
        s.serialize_field("title", &self.title)?;
        s.serialize_field("team", &self.team)?;
        s.serialize_field("xp", &self.xp)?;
        s.serialize_field("description", &self.description)?;
        s.serialize_field("flag_pattern", &mask_flag_pattern(&self.expected_flag))?;
        s.end()
    }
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
