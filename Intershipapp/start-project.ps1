# ============================================================================
# Script de Démarrage du Projet InternshipFlow
# ============================================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  InternshipFlow - Démarrage Complet" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Définir le répertoire du projet
$projectPath = Resolve-Path (Join-Path $PSScriptRoot ".")
Set-Location $projectPath

# Vérifier que Docker est installé
Write-Host "[1/4] Vérification de Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "✅ Docker installé: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker n'est pas installé" -ForegroundColor Red
    exit 1
}

# Vérifier que Docker Desktop est démarré
Write-Host "[2/4] Attente du démarrage de Docker Desktop..." -ForegroundColor Yellow
$maxRetries = 30
$retryCount = 0
while ($retryCount -lt $maxRetries) {
    try {
        docker ps 2>$null | Out-Null
        Write-Host "✅ Docker Desktop est prêt!" -ForegroundColor Green
        break
    } catch {
        $retryCount++
        Write-Host "   En attente... ($retryCount/$maxRetries)" -ForegroundColor Gray
        Start-Sleep -Seconds 2
    }
}

if ($retryCount -eq $maxRetries) {
    Write-Host "❌ Docker n'a pas pu se connecter après $maxRetries tentatives" -ForegroundColor Red
    exit 1
}

# Démarrer tous les services Docker
Write-Host "[3/4] Démarrage des services Docker (MariaDB, Keycloak, Camunda, Alfresco, SonarQube)..." -ForegroundColor Yellow
docker compose up -d

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Services Docker démarrés avec succès!" -ForegroundColor Green
} else {
    Write-Host "❌ Erreur lors du démarrage des services Docker" -ForegroundColor Red
    exit 1
}

# Attendre que les services soient prêts
Write-Host "[4/4] Attente que les services soient prêts (cela peut prendre 2-3 minutes)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ✅ Services Démarrés!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Services disponibles:" -ForegroundColor Yellow
Write-Host "  - Frontend Angular:    http://localhost:4200" -ForegroundColor White
Write-Host "  - Backend API:         http://localhost:8080/api" -ForegroundColor White
Write-Host "  - Keycloak:            http://localhost:8082" -ForegroundColor White
Write-Host "  - Camunda:             http://localhost:8081" -ForegroundColor White
Write-Host "  - Alfresco:            http://localhost:8083" -ForegroundColor White
Write-Host "  - SonarQube:           http://localhost:9000" -ForegroundColor White
Write-Host "  - MariaDB:             localhost:3306" -ForegroundColor White
Write-Host ""
Write-Host "Commandes utiles:" -ForegroundColor Yellow
Write-Host "  - Voir les logs:       docker compose logs -f" -ForegroundColor White
Write-Host "  - Arrêter services:    docker compose down" -ForegroundColor White
Write-Host "  - Redémarrer:          docker compose restart" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
