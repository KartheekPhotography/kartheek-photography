-- Where the couple found us (Instagram ad, Google, referral...), set by hand in the CRM lead drawer.
ALTER TABLE lead_crm ADD COLUMN lead_source TEXT;
