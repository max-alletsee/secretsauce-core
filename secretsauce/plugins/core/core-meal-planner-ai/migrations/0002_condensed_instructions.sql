CREATE TABLE IF NOT EXISTS plugin_core_meal_planner_condensed_instructions (
    recipe_id TEXT PRIMARY KEY,
    revision INTEGER NOT NULL,
    condensed_instructions TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

ALTER TABLE plugin_core_meal_planner_suggestions ADD COLUMN rank_order INTEGER NOT NULL DEFAULT 0;
