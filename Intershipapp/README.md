# InternshipFlow - Gestion des Stages PFE

Application web intelligente pour l'automatisation de la gestion des stages PFE chez SIGA.

## 🎯 Objectif

Automatiser le processus de gestion des stages PFE :
- Gestion des candidatures
- Workflow automatisé avec Camunda
- Archivage des documents (GED)
- Génération automatique des attestations
- Notifications temps réel

## 🏗️ Architecture

```
[ Angular 19 (Frontend) ]
          |
          v
[ Spring Boot 3 (API REST) ]
          |
  -------------------------
  |      |       |       |
 Camunda Keycloak MariaDB Alfresco
```

## 🧩 Technologies

| Couche          | Technologie             |
| --------------- | ----------------------- |
| Frontend        | Angular 19 + PrimeNG    |
| Backend         | Spring Boot 3 (Java 17) |
| Workflow        | Camunda BPM             |
| Sécurité        | Keycloak + JWT          |
| Base de données | MariaDB 11              |
| GED             | Alfresco Community      |
| Reporting       | JasperReports           |
| DevOps          | Docker + GitHub Actions |
| Qualité         | SonarQube               |

## 📁 Structure du projet

```
projet/
├── backend/              # Spring Boot 3
├── frontend/             # Angular 19
├── docker-compose.yml    # Services Docker
├── .env                  # Variables d'environnement
├── docs/                 # Documentation
└── postman/             # Collection Postman
```

## CI/CD & GitHub Actions

Le projet inclut des workflows GitHub Actions pour l'Intégration Continue (CI) du backend et du frontend, l'analyse SonarQube et la construction/push des images Docker. Les workflows se trouvent dans le répertoire `.github/workflows/` :

- `.github/workflows/backend-ci.yml` : build Maven, tests, SonarQube (si `SONAR_LOGIN` défini), build/push image Docker.
- `.github/workflows/frontend-ci.yml` : npm ci, build Angular, tests, SonarQube (si `SONAR_LOGIN` défini), build/push image Docker.

Secrets GitHub recommandés :

- `SONAR_HOST_URL` — URL du serveur SonarQube (ex: `http://sonarqube:9000`)
- `SONAR_LOGIN` — token SonarQube
- `REGISTRY_BACKEND` — adresse de registry pour le backend (ex: `ghcr.io/<owner>/internshipflow-backend`)
- `REGISTRY_FRONTEND` — adresse de registry pour le frontend (ex: `ghcr.io/<owner>/internshipflow-frontend`)
- `DOCKERHUB_USERNAME`, `DOCKERHUB_PASSWORD` — si vous utilisez Docker Hub
- `GITHUB_TOKEN` / `GHCR_TOKEN` — pour pousser sur GitHub Container Registry (GHCR)

Vérifiez les fichiers sous `.github/workflows/` pour des instructions supplémentaires et adaptez les secrets à votre organisation.

## 🚀 Démarrage rapide

### Prérequis

- JDK 17
- Node.js 20+
- Docker & Docker Compose
- Maven
- Angular CLI

### Installation

**Option 1: Démarrage Automatisé (Recommandé)**

1. **Démarrer Docker Desktop**

2. **Exécuter le script de démarrage**
```bash
cd projet
.\start-dev.ps1
```

Le script va automatiquement:
- Vérifier Docker
- Démarrer MariaDB
- Compiler le backend
- Proposer de démarrer le backend

**Option 2: Démarrage Manuel**

1. **Cloner le projet**
```bash
git clone <repository-url>
cd projet
```

2. **Démarrer les services Docker**
```bash
docker compose up --build -d
```

Services optionnels avancÃ©s :
```bash
docker compose --profile extended up -d
```

3. **Démarrer le backend**
```bash
cd backend
mvn spring-boot:run
```

4. **Démarrer le frontend**
```bash
cd frontend
npm install
ng serve
```

### Accès aux services

- **Frontend** : http://localhost:4200
- **Backend API** : http://localhost:8080
- **Keycloak** : http://localhost:8082
- **Camunda** : http://localhost:8081 (`profil extended`)
- **Alfresco** : http://localhost:8083 (`profil extended`)
- **SonarQube** : http://localhost:9000

## 👥 Rôles utilisateurs

- **ADMIN** : Administration complète
- **RH** : Gestion des candidatures et stages
- **SUPERVISEUR** : Suivi des stagiaires
- **ETUDIANT** : Dépôt candidature et documents

## 📚 Documentation

- [Guide de Test MariaDB](GUIDE_TEST_MARIADB.md) - **Nouveau!** Guide complet pour tester avec MariaDB
- [Plan d'implémentation](docs/implementation-plan.md)
- [Guide utilisateur](docs/guide-utilisateur.md)
- [Documentation API](http://localhost:8080/swagger-ui.html)
- [Diagrammes UML](docs/diagrammes-uml.md)

## 🧪 Tests

```bash
# Tests backend
cd backend
mvn test

# Tests frontend
cd frontend
npm test

# Analyse qualité
mvn sonar:sonar
```

## 📦 Déploiement

```bash
# Build images Docker
docker compose build

# Déploiement
docker compose up -d
```

## 📄 Licence

Projet PFE - SIGA

## 👨‍💻 Auteur

Développé dans le cadre d'un Projet de Fin d'Études (PFE)
