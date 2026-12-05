ALTER TABLE plugin_core_ai_provider_usage ADD COLUMN model_key TEXT;
ALTER TABLE plugin_core_ai_provider_usage ADD COLUMN status TEXT NOT NULL DEFAULT 'ok';
