-- Times Cooked and Last Cooked are counted per recipe on every recipe list request,
-- and deleting a recipe looks up its Timeline Entries to unlink them.
CREATE INDEX IF NOT EXISTS idx_timeline_recipe_status ON timeline_entries(recipe_id, status, date);
