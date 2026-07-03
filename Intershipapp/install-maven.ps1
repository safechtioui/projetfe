# ============================================================================
# Script d'Installation Automatique de Maven
# ============================================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Installation de Maven" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
# Definir le repertoire du projet (dossier du script)
$projectPath = Resolve-Path (Join-Path $PSScriptRoot ".")


# Définir les chemins
$mavenVersion = "3.9.6"
$mavenUrl = "https://archive.apache.org/dist/maven/maven-3/$mavenVersion/binaries/apache-maven-$mavenVersion-bin.zip"
$downloadPath = "$env:TEMP\apache-maven.zip"
$installPath = "$env:LOCALAPPDATA\Apache\Maven"

# Créer le dossier d'installation
Write-Host "[1/5] Création du dossier d'installation..." -ForegroundColor Yellow
if (!(Test-Path $installPath)) {
    New-Item -ItemType Directory -Path $installPath -Force | Out-Null
}

# Télécharger Maven
Write-Host "[2/5] Téléchargement de Maven $mavenVersion..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri $mavenUrl -OutFile $downloadPath
    Write-Host "✅ Téléchargement terminé" -ForegroundColor Green
}
catch {
    Write-Host "❌ Erreur lors du téléchargement" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Extraire Maven
Write-Host "[3/5] Extraction de Maven..." -ForegroundColor Yellow
try {
    Expand-Archive -Path $downloadPath -DestinationPath $installPath -Force
    Write-Host "✅ Extraction terminée" -ForegroundColor Green
}
catch {
    Write-Host "❌ Erreur lors de l'extraction" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Ajouter au PATH
Write-Host "[4/5] Configuration du PATH..." -ForegroundColor Yellow
$mavenBinPath = "$installPath\apache-maven-$mavenVersion\bin"

# Vérifier si déjà dans le PATH
$currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($currentPath -notlike "*$mavenBinPath*") {
    try {
        [Environment]::SetEnvironmentVariable(
            "Path",
            "$currentPath;$mavenBinPath",
            "User"
        )
        Write-Host "✅ PATH mis à jour" -ForegroundColor Green
    }
    catch {
        Write-Host "⚠️ Impossible de modifier le PATH système" -ForegroundColor Yellow
        Write-Host "   Ajoutez manuellement: $mavenBinPath" -ForegroundColor Yellow
    }
}
else {
    Write-Host "✅ Maven déjà dans le PATH" -ForegroundColor Green
}

# Mettre à jour le PATH pour la session actuelle
$env:Path += ";$mavenBinPath"

# Nettoyer
Write-Host "[5/5] Nettoyage..." -ForegroundColor Yellow
Remove-Item $downloadPath -Force
Write-Host "✅ Nettoyage terminé" -ForegroundColor Green

# Vérifier l'installation
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Vérification de l'installation" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

try {
    $mvnVersion = & "$mavenBinPath\mvn" -version
    Write-Host "✅ Maven installé avec succès!" -ForegroundColor Green
    Write-Host ""
    Write-Host $mvnVersion
}
catch {
    Write-Host "❌ Erreur lors de la vérification" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Installation terminée!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️ IMPORTANT: Redémarrez PowerShell pour que le PATH soit mis à jour" -ForegroundColor Yellow
Write-Host ""
Write-Host "Ensuite, vous pourrez compiler le projet:" -ForegroundColor Yellow
Write-Host "  cd $projectPath\backend" -ForegroundColor White
Write-Host "  mvn clean install" -ForegroundColor White
Write-Host "  mvn spring-boot:run" -ForegroundColor White
Write-Host ""
