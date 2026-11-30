-- How much of each cost/expense has actually been paid out (for "Profit left").
ALTER TABLE booking_costs ADD COLUMN paid_amount INTEGER NOT NULL DEFAULT 0;
