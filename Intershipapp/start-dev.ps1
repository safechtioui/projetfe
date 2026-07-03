# ============================================================================
# Script de Demarrage Rapide - InternshipFlow
# ============================================================================
# Ce script automatise le demarrage de l'application InternshipFlow avec MariaDB
# ============================================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  InternshipFlow - Demarrage Rapide" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Definir le repertoire du projet (dossier du script)
$projectPath = Resolve-Path (Join-Path $PSScriptRoot ".")
Set-Location $projectPath

# Forcer Java 17 pour eviter les erreurs de build/tests
$jdk17Path = "C:\Program Files\Java\jdk-17"
if (-not (Test-Path $jdk17Path)) {
    Write-Host "[ERREUR] JDK 17 introuvable: $jdk17Path" -ForegroundColor Red
    Write-Host "Installez Java 17 puis relancez le script." -ForegroundColor Yellow
    exit 1
}
$env:JAVA_HOME = $jdk17Path
$env:Path = "$env:JAVA_HOME\bin;$env:Path"

# Resoudre la commande Maven
$mvnCmd = (Get-Command mvn -ErrorAction SilentlyContinue)?.Source
if (-not $mvnCmd) {
    $defaultMaven = "C:\Users\chtio\maven\apache-maven-3.9.9\bin\mvn.cmd"
    if (Test-Path $defaultMaven) {
        $mvnCmd = $defaultMaven
    } else {
        Write-Host "[ERREUR] Maven introuvable (mvn)." -ForegroundColor Red
        Write-Host "Ajoutez Maven au PATH ou installez-le dans: $defaultMaven" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host "Java active:" -ForegroundColor Yellow
java -version
Write-Host "Maven utilise: $mvnCmd" -ForegroundColor Green
Write-Host ""

# Verifier que Docker est installe
Write-Host "[1/6] Verification de Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "[OK] Docker installe: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERREUR] Docker n'est pas installe ou n'est pas dans le PATH" -ForegroundColor Red
    exit 1
}

# Verifier que Docker Desktop est demarre
Write-Host "[2/6] Verification que Docker Desktop est demarre..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "[OK] Docker Desktop est demarre" -ForegroundColor Green
} catch {
    Write-Host "[ERREUR] Docker Desktop n'est pas demarre" -ForegroundColor Red
    Write-Host "Veuillez demarrer Docker Desktop et reessayer." -ForegroundColor Yellow
    exit 1
}

# Demarrer MariaDB
Write-Host "[3/6] Demarrage de MariaDB..." -ForegroundColor Yellow
Set-Location $projectPath
docker compose up -d mariadb

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] MariaDB demarre avec succes" -ForegroundColor Green
} else {
    Write-Host "[ERREUR] Erreur lors du demarrage de MariaDB" -ForegroundColor Red
    exit 1
}

# Attendre que MariaDB soit pret
Write-Host "[4/6] Attente que MariaDB soit pret..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

$maxAttempts = 30
$attempt = 0
$ready = $false

while ($attempt -lt $maxAttempts -and -not $ready) {
    $attempt++
    try {
        $logs = docker compose logs mariadb 2>&1 | Select-String "ready for connections"
        if ($logs) {
            $ready = $true
            Write-Host "[OK] MariaDB est pret" -ForegroundColor Green
        } else {
            Write-Host "Tentative $attempt/$maxAttempts..." -ForegroundColor Gray
            Start-Sleep -Seconds 2
        }
    } catch {
        Write-Host "Tentative $attempt/$maxAttempts..." -ForegroundColor Gray
        Start-Sleep -Seconds 2
    }
}

if (-not $ready) {
    Write-Host "[ERREUR] Timeout: MariaDB n'est pas pret apres $maxAttempts tentatives" -ForegroundColor Red
    Write-Host "Verifiez les logs: docker compose logs mariadb" -ForegroundColor Yellow
    exit 1
}

# Compiler le backend
Write-Host "[5/6] Compilation du backend..." -ForegroundColor Yellow
Set-Location (Join-Path $projectPath "backend")
& $mvnCmd clean install -DskipTests -q

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Backend compile avec succes" -ForegroundColor Green
} else {
    Write-Host "[ERREUR] Erreur lors de la compilation du backend" -ForegroundColor Red
    exit 1
}

# Afficher les instructions pour demarrer le backend
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Configuration terminee" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pour demarrer le backend, executez:" -ForegroundColor Yellow
Write-Host "  cd $projectPath\backend" -ForegroundColor White
Write-Host '  $env:SPRING_PROFILES_ACTIVE = "mariadb"' -ForegroundColor White
Write-Host "  & '$mvnCmd' spring-boot:run" -ForegroundColor White
Write-Host ""
Write-Host "Ensuite, testez l'application:" -ForegroundColor Yellow
Write-Host "  - Health Check: http://localhost:8080/api/actuator/healthcheck" -ForegroundColor White
Write-Host "  - Swagger UI: http://localhost:8080/api/swagger-ui.html" -ForegroundColor White
Write-Host ""
Write-Host "Pour executer les tests SQL:" -ForegroundColor Yellow
Write-Host "  docker exec -i internshipflow-mariadb mysql -uroot -proot internshipflow < $projectPath\test-mariadb.sql" -ForegroundColor White
Write-Host ""
Write-Host "Pour arreter MariaDB:" -ForegroundColor Yellow
Write-Host "  docker compose stop mariadb" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Demander si l'utilisateur veut demarrer le backend maintenant
$response = Read-Host "Voulez-vous demarrer le backend maintenant? (O/N)"
if ($response -eq "O" -or $response -eq "o") {
    Write-Host ""
    Write-Host "[6/6] Demarrage du backend..." -ForegroundColor Yellow
    Write-Host "Appuyez sur Ctrl+C pour arreter le backend" -ForegroundColor Gray
    Write-Host ""
    $env:SPRING_PROFILES_ACTIVE = "mariadb"
    & $mvnCmd spring-boot:run
} else {
    Write-Host ""
    Write-Host "[OK] Pret! Demarrez le backend quand vous le souhaitez." -ForegroundColor Green
    Write-Host ""
}
