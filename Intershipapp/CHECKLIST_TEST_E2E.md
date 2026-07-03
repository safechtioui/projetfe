# Checklist de Test E2E - InternshipFlow

Ce document sert a verifier le fonctionnement de bout en bout du projet avant demonstration ou soutenance.

## 1. Verification technique de base

- [ ] Les conteneurs Docker principaux sont demarres
- [ ] Le frontend est accessible sur `http://localhost:4200`
- [ ] Le backend est accessible sur `http://localhost:8080/api`
- [ ] Swagger est accessible sur `http://localhost:8080/api/swagger-ui.html`
- [ ] Keycloak est accessible sur `http://localhost:8082`
- [ ] Le service IA est accessible sur `http://localhost:8090/health`

## 2. Parcours Etudiant

### Connexion

- [ ] Se connecter avec un compte ayant le role `ETUDIANT`
- [ ] Verifier la redirection vers le dashboard etudiant

### Profil etudiant

- [ ] Creer un profil etudiant
- [ ] Verifier que le profil est bien enregistre
- [ ] Verifier que l'email recupere depuis Keycloak est correct

### Depot candidature

- [ ] Creer une nouvelle candidature
- [ ] Verifier que la candidature apparait dans la liste `Mes candidatures`
- [ ] Verifier que le sujet, le statut et la date sont visibles

### Depot document

- [ ] Selectionner une candidature
- [ ] Uploader un CV
- [ ] Verifier que le document apparait dans la liste
- [ ] Verifier que le telechargement fonctionne

### Notifications

- [ ] Ouvrir la zone de notifications
- [ ] Verifier qu'aucune erreur bloquante n'apparait

## 3. Parcours RH

### Connexion

- [ ] Se connecter avec un compte ayant le role `RH`
- [ ] Verifier l'acces au dashboard RH

### Dashboard RH

- [ ] Verifier l'affichage des indicateurs principaux
- [ ] Verifier l'affichage des candidatures recentes
- [ ] Verifier l'affichage des taches workflow

### Gestion des candidatures

- [ ] Ouvrir la liste des candidatures
- [ ] Rechercher une candidature
- [ ] Ouvrir l'analyse IA d'une candidature
- [ ] Verifier le score, la recommandation et les raisons
- [ ] Accepter une candidature
- [ ] Verifier que le statut change correctement

### Workflow

- [ ] Demarrer le workflow d'une candidature si necessaire
- [ ] Lister les taches de la candidature
- [ ] Completer une tache de decision
- [ ] Verifier l'evolution du suivi

## 4. Parcours Stage

- [ ] Creer un stage depuis une candidature acceptee
- [ ] Verifier que le stage apparait dans la liste des stages
- [ ] Ouvrir la fiche stage
- [ ] Modifier le stage
- [ ] Verifier la mise a jour du statut

## 5. Parcours Attestation

- [ ] Ouvrir la page des attestations
- [ ] Generer une attestation pour un stage
- [ ] Verifier que l'attestation apparait dans l'historique
- [ ] Ouvrir le PDF genere

## 6. Parcours Documents RH

- [ ] Ouvrir la page de recherche documentaire
- [ ] Rechercher un document par mot-cle
- [ ] Filtrer par type
- [ ] Filtrer par date
- [ ] Telecharger un document depuis le resultat

## 7. Verification API avec Postman

- [ ] Importer la collection Postman du projet
- [ ] Renseigner la variable `token`
- [ ] Tester au moins :
  - [ ] creation profil etudiant
  - [ ] creation candidature
  - [ ] liste candidatures
  - [ ] analyse IA
  - [ ] creation stage
  - [ ] generation attestation
  - [ ] recherche document

## 8. Verification finale avant demonstration

- [ ] Le frontend ne montre plus la page par defaut Nginx
- [ ] Les principaux ecrans se chargent sans erreur bloquante
- [ ] Le backend repond dans Swagger
- [ ] Le scenario etudiant -> RH -> stage -> attestation fonctionne
- [ ] La collection Postman est importable
- [ ] Le guide utilisateur est present
- [ ] Le cahier d'avancement est a jour

## 9. Resultat attendu

Si cette checklist est validee, le projet est presentable avec :

- un socle applicatif fonctionnel ;
- un parcours metier demonstrable ;
- des livrables de test et de documentation exploitables.
