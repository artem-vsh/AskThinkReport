# Top-down preview

## Likely answer
**900 employees are affected** under the validated scope assumption that “employees affected” means the full in-scope Employee Master population.

**Evidence status:** sourced from the selected workbook structure and validated scope. Employee Master rows `A2:E901` are in scope with no exclusions, and each row is treated as one person/headcount. `Overview!B6` is also configured to count Employee Master column A rows `A2:A901`.

## What can be drafted now
- The top-line affected headcount is **900 employees**.
- The selected authoritative source is `BioTech_USA_Contractor_Transition_Master.xlsx`, using `Employee Master!A2:E901` for the affected population.
- Contractor-option allocation can be described as a proposed future contractor view, because `New Contractor Options!B5:B7` are scoped as proposed future contractor options, not final selected contractors.

## What remains provisional
- If “employees affected” is intended to mean something narrower than the full Employee Master population, the 900 headcount should be redefined against that narrower criterion.
- Breakdowns by proposed contractor option or department require calculated workbook values or raw cell values from the referenced ranges before chart-ready split counts can be shown.

## Visuals needed
1. **Total affected headcount callout** — show 900 employees affected.
2. **Proposed contractor option allocation** — blocked until option-level calculated values or raw Employee Master column E values are available.
3. **Department by proposed option table** — blocked until Selection Summary calculated values or raw Employee Master department/option values are available.