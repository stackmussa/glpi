# OpenAPI & Constraint-Driven Data Generator

**Spec:** [glpi-tickets-sqe.openapi.yaml](../../openapi/glpi-tickets-sqe.openapi.yaml)  
**Generator:** [generate_from_openapi.py](../../scripts/team/generate_api_data/generate_from_openapi.py)  
**Generated Output:** [generated_api_data.json](../../tests/team/fixtures/generated_api_data.json)

## 1. Tool Versions & Command (Windows PowerShell)

- **Python:** `3.13.5`
- **PyYAML:** `6.0.3`
- **Command:**
  ```powershell
  Set-Location "E:\S5\SQE\Project\glpi"
  python .\scripts\team\generate_api_data\generate_from_openapi.py
  ```

## 2. Two-Constraint Change Demonstration (Before vs. After)

To prove the generator dynamically reads constraints from the OpenAPI spec:
1. **Constraint 1 changed:** `TicketCreate.properties.urgency.maximum` changed from `5` to `4` (and `enum` `[1,2,3,4]`).
2. **Constraint 2 changed:** `TicketCreate.properties.name.minLength` changed from `1` to `5`.
3. Regenerated into `tests/team/results/generated_api_data_after_demo.json` and compared against `generated_api_data.json`:
   - `urgency` 3-point BVA shifted from `below_max=4, at_max=5, above_max=6` to `below_max=3, at_max=4, above_max=5`.
   - `name` 3-point BVA shifted from `below_minLength=0 (""), at_minLength=1 ("a"), above_minLength=2 ("aa")` to `below_minLength=4 ("aaaa"), at_minLength=5 ("aaaaa"), above_minLength=6 ("aaaaaa")`.
