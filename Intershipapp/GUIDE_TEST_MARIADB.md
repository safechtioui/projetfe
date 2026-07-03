# Guide de Test MariaDB - InternshipFlow

Ce guide vous explique comment tester l'application InternshipFlow avec MariaDB.

## 📋 Prérequis

- Docker Desktop installé et **démarré**
- JDK 17 installé
- Maven installé
- HeidiSQL, MySQL Workbench, ou DBeaver (optionnel pour les tests SQL)

## 🚀 Étape 1: Démarrer Docker Desktop

> [!IMPORTANT]
> **Docker Desktop doit être démarré avant de continuer**

1. Ouvrez Docker Desktop
2. Attendez que Docker soit complètement démarré (icône verte dans la barre des tâches)
3. Vérifiez que Docker fonctionne:

```powershell
docker --version
docker ps
```

## 🗄️ Étape 2: Démarrer MariaDB

### Option A: Démarrer uniquement MariaDB

```powershell
cd c:\Users\chtio\OneDrive\Bureau\projet
docker-compose up -d mariadb
```

### Option B: Démarrer tous les services

```powershell
cd c:\Users\chtio\OneDrive\Bureau\projet
docker-compose up -d
```

### Vérifier que MariaDB est démarré

```powershell
docker-compose ps
```

Vous devriez voir:
```
NAME                        STATUS
internshipflow-mariadb      Up
```

### Vérifier les logs de MariaDB

```powershell
docker-compose logs mariadb
```

Attendez de voir le message: `ready for connections`

## 🔧 Étape 3: Compiler le Backend

```powershell
cd c:\Users\chtio\OneDrive\Bureau\projet\backend
mvn clean install -DskipTests
```

> [!NOTE]
> L'option `-DskipTests` permet de compiler sans exécuter les tests unitaires

## ▶️ Étape 4: Démarrer le Backend

```powershell
cd c:\Users\chtio\OneDrive\Bureau\projet\backend
mvn spring-boot:run
```

### Vérifier le démarrage

Vous devriez voir dans les logs:
- ✅ `Started InternshipFlowApplication in X seconds`
- ✅ `HikariPool-1 - Start completed`
- ✅ Création automatique des tables (grâce à `ddl-auto: update`)

### En cas d'erreur

Si vous voyez des erreurs de connexion à MariaDB:

1. **Vérifier que MariaDB est démarré:**
   ```powershell
   docker-compose ps mariadb
   ```

2. **Vérifier les logs MariaDB:**
   ```powershell
   docker-compose logs mariadb
   ```

3. **Redémarrer MariaDB:**
   ```powershell
   docker-compose restart mariadb
   ```

## 🧪 Étape 5: Tester l'API

### Test 1: Health Check

Ouvrez votre navigateur ou utilisez curl:

```powershell
curl http://localhost:8081/api/actuator/health
```

Réponse attendue:
```json
{
  "status": "UP"
}
```

### Test 2: Swagger UI

Ouvrez votre navigateur:
```
http://localhost:8081/api/swagger-ui.html
```

Vous devriez voir la documentation interactive de l'API.

### Test 3: Tester les endpoints

Dans Swagger UI, testez les endpoints suivants:

1. **GET** `/api/etudiants` - Liste des étudiants
2. **POST** `/api/etudiants` - Créer un étudiant
3. **GET** `/api/candidatures` - Liste des candidatures

## 🗃️ Étape 6: Se Connecter à MariaDB

### Option A: Ligne de commande

```powershell
docker exec -it internshipflow-mariadb mysql -uroot -proot123 internshipflow
```

### Option B: HeidiSQL / MySQL Workbench

**Paramètres de connexion:**
- **Host:** localhost
- **Port:** 3306
- **User:** root
- **Password:** root123
- **Database:** internshipflow

## 📊 Étape 7: Exécuter les Scripts de Test SQL

### Dans le client MariaDB

```sql
-- 1. Vérifier que la base existe
USE internshipflow;

-- 2. Vérifier les tables créées par Hibernate
SHOW TABLES;

-- 3. Vérifier la structure des tables
DESCRIBE etudiants;
DESCRIBE candidatures;
DESCRIBE stages;

-- 4. Insérer des données de test
INSERT INTO etudiants (nom, prenom, email, telephone, ecole, niveau, moyenne, competences, created_at)
VALUES 
    ('Doe', 'Jane', 'jane.doe@example.com', '0600000000', 'ENSI', 'Master', 15.5, 'Java,Angular,Spring Boot', CURDATE()),
    ('Smith', 'John', 'john.smith@example.com', '0611111111', 'ENIT', 'Ingénieur', 16.0, 'Spring Boot,React,Docker', CURDATE()),
    ('Martin', 'Marie', 'marie.martin@example.com', '0622222222', 'ESPRIT', 'Licence', 14.8, 'Python,Django,PostgreSQL', CURDATE());

-- 5. Vérifier les insertions
SELECT * FROM etudiants;

-- 6. Insérer des candidatures
INSERT INTO candidatures (etudiant_id, sujet_pfe, description, statut, date_depot)
VALUES 
    (1, 'Intelligence Artificielle pour la Gestion RH', 'Développement d\'une application IA pour automatiser le recrutement', 'DEPOSEE', CURDATE()),
    (2, 'Plateforme E-commerce avec Microservices', 'Architecture microservices avec Spring Cloud', 'EN_COURS', CURDATE()),
    (3, 'Application Mobile de Gestion de Projet', 'Application mobile cross-platform avec React Native', 'DEPOSEE', CURDATE());

-- 7. Vérifier les candidatures avec les étudiants
SELECT 
    c.id,
    c.sujet_pfe,
    c.statut,
    c.date_depot,
    e.nom,
    e.prenom,
    e.email,
    e.ecole
FROM candidatures c
JOIN etudiants e ON c.etudiant_id = e.id;

-- 8. Statistiques
SELECT 
    'Étudiants' as type, COUNT(*) as nombre FROM etudiants
UNION ALL
SELECT 
    'Candidatures' as type, COUNT(*) as nombre FROM candidatures
UNION ALL
SELECT 
    'Stages' as type, COUNT(*) as nombre FROM stages;

-- 9. Candidatures par statut
SELECT statut, COUNT(*) as nombre 
FROM candidatures 
GROUP BY statut;
```

### Ou exécuter le script de test existant

```powershell
# Copier le script dans le conteneur
docker cp c:\Users\chtio\OneDrive\Bureau\projet\test-mariadb.sql internshipflow-mariadb:/tmp/

# Exécuter le script
docker exec -i internshipflow-mariadb mysql -uroot -proot123 internshipflow < c:\Users\chtio\OneDrive\Bureau\projet\test-mariadb.sql
```

## 🔍 Étape 8: Vérifier via l'API

Après avoir inséré les données de test, vérifiez-les via l'API:

### Récupérer tous les étudiants

```powershell
curl http://localhost:8081/api/etudiants
```

### Récupérer toutes les candidatures

```powershell
curl http://localhost:8081/api/candidatures
```

### Créer un nouvel étudiant via l'API

```powershell
curl -X POST http://localhost:8081/api/etudiants `
  -H "Content-Type: application/json" `
  -d '{
    "nom": "Dupont",
    "prenom": "Pierre",
    "email": "pierre.dupont@example.com",
    "telephone": "0633333333",
    "ecole": "INSAT",
    "niveau": "Master",
    "moyenne": 15.2,
    "competences": "Java,Spring,Angular"
  }'
```

## 🛑 Arrêter les Services

### Arrêter le backend

Dans le terminal où le backend tourne, appuyez sur `Ctrl+C`

### Arrêter MariaDB

```powershell
docker-compose stop mariadb
```

### Arrêter tous les services

```powershell
docker-compose down
```

### Arrêter et supprimer les données

> [!CAUTION]
> **Cette commande supprime toutes les données de la base de données!**

```powershell
docker-compose down -v
```

## 🐛 Résolution des Problèmes

### Problème: "unable to get image 'mariadb:11'"

**Cause:** Docker Desktop n'est pas démarré

**Solution:**
1. Démarrez Docker Desktop
2. Attendez qu'il soit complètement démarré
3. Réessayez `docker-compose up -d mariadb`

### Problème: "Connection refused" ou "Communications link failure"

**Cause:** MariaDB n'est pas encore prêt

**Solution:**
1. Vérifiez les logs: `docker-compose logs mariadb`
2. Attendez de voir "ready for connections"
3. Redémarrez le backend

### Problème: "Access denied for user 'root'"

**Cause:** Mauvais mot de passe dans `.env`

**Solution:**
1. Vérifiez le fichier `.env`:
   ```
   DB_PASSWORD=root123
   ```
2. Redémarrez MariaDB: `docker-compose restart mariadb`

### Problème: "Table 'internshipflow.etudiants' doesn't exist"

**Cause:** Les tables n'ont pas été créées automatiquement

**Solution:**
1. Vérifiez que `ddl-auto: update` est configuré dans `application.yml`
2. Redémarrez le backend
3. Vérifiez les logs pour voir si les tables sont créées

### Problème: Port 3306 déjà utilisé

**Cause:** Une autre instance de MySQL/MariaDB utilise le port 3306

**Solution:**
1. Arrêtez l'autre instance de MySQL/MariaDB
2. Ou modifiez le port dans `docker-compose.yml`:
   ```yaml
   ports:
     - "3307:3306"
   ```
3. Et dans `.env`:
   ```
   DB_PORT=3307
   ```

## 📝 Commandes Utiles

### Voir les logs en temps réel

```powershell
# Backend
cd c:\Users\chtio\OneDrive\Bureau\projet\backend
mvn spring-boot:run

# MariaDB
docker-compose logs -f mariadb
```

### Redémarrer les services

```powershell
# Redémarrer MariaDB
docker-compose restart mariadb

# Redémarrer tous les services
docker-compose restart
```

### Voir l'état des conteneurs

```powershell
docker-compose ps
```

### Nettoyer complètement

```powershell
# Arrêter et supprimer tout
docker-compose down -v

# Supprimer les images
docker-compose down --rmi all -v
```

## 🎯 Checklist de Test

- [ ] Docker Desktop démarré
- [ ] MariaDB démarré avec `docker-compose up -d mariadb`
- [ ] Backend compilé avec `mvn clean install`
- [ ] Backend démarré avec `mvn spring-boot:run`
- [ ] Health check OK: `http://localhost:8081/api/actuator/health`
- [ ] Swagger UI accessible: `http://localhost:8081/api/swagger-ui.html`
- [ ] Connexion à MariaDB réussie
- [ ] Tables créées automatiquement
- [ ] Données de test insérées
- [ ] API testée avec succès

## 📚 Ressources

- **Swagger UI:** http://localhost:8081/api/swagger-ui.html
- **Health Check:** http://localhost:8081/api/actuator/health
- **H2 Console (si activé):** http://localhost:8081/api/h2-console
- **Logs Backend:** `c:\Users\chtio\OneDrive\Bureau\projet\backend\logs\internshipflow.log`

## 🎉 Félicitations!

Si tous les tests passent, votre application InternshipFlow fonctionne correctement avec MariaDB! 🚀
