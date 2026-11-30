-- Term sheet: each payment stage carries its own wording ({amount} and {pct} are filled in when the PDF is made)
ALTER TABLE payment_milestones ADD COLUMN terms TEXT;
