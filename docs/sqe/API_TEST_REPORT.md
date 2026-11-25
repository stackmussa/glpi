# API & Integration Test Report — GLPI 12.0.2 (P06)

**Test Suite:** [test_ticket_workflows_api.py](../../tests/team/api/test_ticket_workflows_api.py)  
**Data Source:** [generated_api_data.json](../../tests/team/fixtures/generated_api_data.json)  
**Target:** `http://127.0.0.1:8080/api.php/v2.1`

## 1. Windows PowerShell Run Command
```powershell
Set-Location "E:\S5\SQE\Project\glpi"
python .\tests\team\api\test_ticket_workflows_api.py
```

## 2. Observed Endpoint Weaknesses / Real Defects in GLPI 12.0.2

| Defect ID | Endpoint | Input / Condition | Expected | Actual Observed in GLPI 12.0.2 |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-API-01** | `POST /Assistance/Ticket` | `urgency = 0` or `6` (outside OpenAPI `enum [1..5]`) | HTTP `400` validation error | Returns HTTP `201` and silently defaults `urgency` to `3` (`Medium`) via `urgency_mask` |
| **DEF-API-02** | `PATCH /Assistance/Ticket/{id}` | `Self-Service` attempts `{"status": 5}` | HTTP `403 Forbidden` | Returns HTTP `500` (`Failed to update item(s)`), though persisted DB status remains `1` |
| **DEF-API-03** | `PATCH /Assistance/Ticket/{id}` | `Technician` sends `{"status": 99}` (invalid status) | HTTP `400` validation error | Returns HTTP `200` and persists `"status": {"id": 99, "name": "99"}` |
| **DEF-API-04** | `POST /Assistance/Ticket` | Missing `name` and `content` (`{"urgency": 3}`) | HTTP `400` validation error | Returns HTTP `201` and creates a blank-title/content ticket |
