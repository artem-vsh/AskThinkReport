# Affected employee headcount preview

**Likely answer: 900 employees affected.** Evidence status: sourced to the selected workbook structure and answered scope assumptions.

Affected employees are interpreted as the full in-scope Employee Master population. The selected workbook uses `Overview!B6 = COUNTA('Employee Master'!A2:A901)` for the employee count, and the validated scope treats `Employee Master!A2:E901` as authoritative, includes all rows in that range, and confirms one row equals one person/headcount. Rows 2 through 901 represent 900 in-scope headcount records.

## Provisional notes

- The effective date is answered as “Today,” but no specific calendar date is supplied.
- Employee Master column definitions were not explicitly provided; this headcount answer relies on row presence and the confirmed row-to-headcount unit, not on column semantics beyond the counted row range.