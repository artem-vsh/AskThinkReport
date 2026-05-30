# Top-down preview

## Likely answer

**900 employees are affected** if “affected employees” means the total Employee Master population in scope. Evidence status: **supported as an in-scope row/headcount derivation**, not as a supplied cached formula value. The selected workbook is the authoritative source for employee counts; Employee Master rows A2:E901 are in scope; the user answered that all rows are included; and each row represents one person/headcount. Overview!B6 also counts Employee Master!A2:A901 using `COUNTA`.

## What can be drafted now

- **Affected employee headcount:** 900 employees.
- **Counting basis:** Employee Master!A2:E901 contains the in-scope employee population, with one row equal to one person/headcount.
- **Workbook formula lineage:** Overview!B6 counts Employee Master!A2:A901 with `=COUNTA('Employee Master'!A2:A901)`.

## Provisional / interpretation risk

- If “affected employees” instead means employees assigned to the proposed future contractor options, the appropriate workbook lineage is Selection Summary!B8, which sums Selection Summary!B5:B7. The calculated cell value for that summary is not provided in the metadata.
- The Employee Master column definitions were not fully supplied; the user answered “Please assume,” so the report should avoid unsupported interpretation beyond the count formulas and answered scope constraints.
- The effective date was answered as “Today,” but no explicit workbook date field is available in the extracted structure.

## Visuals needed

- A headline callout for the affected employee headcount.
- A small evidence table showing the count basis, workbook range, and formula lineage.
- An option-level breakdown by proposed future contractor option only if calculated values for Selection Summary!A5:B8 are available or recalculated.