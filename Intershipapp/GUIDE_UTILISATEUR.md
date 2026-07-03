# Guide Utilisateur - InternshipFlow

Ce guide presente les principaux parcours disponibles dans l'application a ce stade du projet.

## 1. Acces a l'application

Une fois les services demarres, les acces principaux sont :

- Frontend : `http://localhost:4200`
- Backend API : `http://localhost:8080/api`
- Swagger : `http://localhost:8080/api/swagger-ui.html`
- Keycloak : `http://localhost:8082`
- Camunda : `http://localhost:8081`

L'authentification se fait via Keycloak. Selon le role connecte, l'utilisateur est redirige vers son espace.

## 2. Roles disponibles

Les roles pris en charge dans l'application sont :

- `ETUDIANT`
- `RH`
- `SUPERVISEUR`
- `ADMIN`

## 3. Parcours Etudiant

### 3.1 Connexion

L'etudiant se connecte via Keycloak. Apres authentification, il accede au dashboard etudiant.

### 3.2 Creation du profil etudiant

Depuis le dashboard, l'etudiant peut creer son profil en renseignant :

- nom
- prenom
- telephone
- ecole
- niveau
- moyenne
- competences

L'email est recupere automatiquement depuis Keycloak.

### 3.3 Depot d'une candidature

Une fois le profil cree, l'etudiant peut deposer une candidature en renseignant :

- sujet PFE
- description

La candidature est automatiquement rattachee au compte etudiant connecte.

### 3.4 Consultation des candidatures

L'etudiant peut consulter la liste de ses candidatures avec :

- l'identifiant
- le sujet
- le statut
- le score
- la date de depot

### 3.5 Depot de documents

Pour chaque candidature, l'etudiant peut deposer un document parmi les types suivants :

- CV
- lettre de motivation
- convention
- rapport
- presentation
- attestation
- autre

L'etudiant peut aussi consulter et telecharger les documents deja ajoutes.

### 3.6 Notifications

L'etudiant peut consulter ses notifications recentes dans son espace. Ces notifications remontent les informations liees au suivi du dossier.

## 4. Parcours RH

### 4.1 Tableau de bord RH

Le role RH accede a un tableau de pilotage avec :

- nombre total de candidatures
- nombre de stages
- nombre d'attestations
- taux d'acceptation
- liste des candidatures recentes
- liste des taches Camunda
- notifications

### 4.2 Gestion des candidatures

Dans l'ecran `Candidatures`, le RH peut :

- consulter toutes les candidatures
- filtrer par statut
- rechercher une candidature
- consulter le score IA
- consulter l'analyse detaillee IA
- accepter ou rejeter une candidature
- importer ou remplacer le CV
- creer un stage a partir d'une candidature acceptee
- consulter les taches Camunda associees

### 4.3 Analyse IA

Pour chaque candidature, le RH peut ouvrir une analyse detaillee contenant :

- score
- confiance
- recommandation
- raisons de la recommandation
- source du score
- version du modele

### 4.4 Gestion des stages

Dans l'ecran `Stages`, le RH peut :

- consulter la liste des stages
- rechercher par sujet, statut ou superviseur
- modifier un stage
- mettre a jour les dates
- mettre a jour le superviseur
- changer le statut du stage
- acceder a la candidature liee
- preparer la generation d'une attestation

### 4.5 Gestion des attestations

Dans l'ecran `Attestations`, le RH peut :

- choisir un stage
- choisir un type d'attestation
- generer une attestation
- consulter l'historique des attestations
- ouvrir le PDF genere

### 4.6 Recherche documentaire

Dans l'ecran `Documents`, le RH peut rechercher les documents en utilisant :

- une recherche libre
- le type de document
- une date de debut
- une date de fin

Le resultat affiche notamment :

- nom du document
- type
- etudiant
- ecole
- sujet
- date d'upload

Chaque document peut etre telecharge.

## 5. Workflow Camunda

Une partie du processus metier est reliee a Camunda. Depuis l'application, le RH peut :

- consulter les taches en cours
- valider ou rejeter une candidature
- completer une tache liee a la creation de stage

## 6. API et documentation

La documentation des endpoints est disponible via Swagger :

- `http://localhost:8080/api/swagger-ui.html`

Elle permet de tester rapidement les routes backend exposees par l'application.

## 7. Scenario de demonstration conseille

Pour une demonstration simple du projet, l'ordre recommande est :

1. connexion avec un compte etudiant
2. creation du profil etudiant
3. depot d'une candidature
4. depot d'un CV
5. connexion avec un compte RH
6. consultation de la candidature
7. affichage de l'analyse IA
8. acceptation de la candidature
9. creation du stage
10. generation de l'attestation
11. recherche et telechargement du document

## 8. Limites actuelles

Ce guide couvre les fonctionnalites visibles et accessibles dans le projet actuel. Certaines parties du cahier de charge initial restent encore a finaliser ou a stabiliser.
