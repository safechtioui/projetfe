Guide des Workflows GitHub Actions

Ce dossier contient les workflows CI pour le backend et le frontend.

Secrets recommandés à ajouter dans `Settings > Secrets and variables > Actions` :

- `SONAR_HOST_URL` : URL du serveur SonarQube (ex: http://sonarqube:9000)
- `SONAR_LOGIN` : Token SonarQube
- `REGISTRY_BACKEND` : registry complète pour l'image backend (ex: ghcr.io/<owner>/internshipflow-backend)
- `REGISTRY_FRONTEND` : registry complète pour l'image frontend (ex: ghcr.io/<owner>/internshipflow-frontend)
- `DOCKERHUB_USERNAME` / `DOCKERHUB_PASSWORD` : (optionnel) pour Docker Hub
- `GHCR_TOKEN` : (optionnel) token pour GHCR si `GITHUB_TOKEN` n'est pas utilisé

Activation :
- Les jobs de build/push d'images s'exécutent sur la branche `main`. Adaptez les conditions dans les workflows si vous utilisez une autre stratégie.

Remarques :
- Assurez-vous d'avoir un `Dockerfile` à la racine du `backend/` et `frontend/` (des fichiers modèles ont été ajoutés au projet).
- Les étapes SonarQube sont optionnelles et ne s'exécutent que si `SONAR_LOGIN` est défini.
