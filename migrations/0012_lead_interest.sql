-- Lead interest (Hot / Warm / Cold) with an optional short reason, independent of the pipeline stage.
ALTER TABLE lead_crm ADD COLUMN interest TEXT;
ALTER TABLE lead_crm ADD COLUMN interest_note TEXT;
