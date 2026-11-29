$ErrorActionPreference = "Stop"
$env:PATH = "E:\Docker\Docker\resources\bin;" + $env:PATH
Set-Location "E:\S5\SQE\Project\glpi"
docker exec glpi-sqe-app php scripts/team/reset/reset_sqe.php
