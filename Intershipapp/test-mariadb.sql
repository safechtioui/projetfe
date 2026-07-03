-- ============================================================================
-- Script de Test Complet pour InternshipFlow avec MariaDB
-- ============================================================================
-- Ce script teste la connexion, crée des données de test et vérifie le bon
-- fonctionnement de l'application avec MariaDB
-- ============================================================================

-- 1. Vérifier que la base existe et l'utiliser
USE internshipflow;

-- 2. Afficher toutes les tables créées par Hibernate
SHOW TABLES;

-- 3. Vérifier la structure des tables principales
DESCRIBE etudiants;
DESCRIBE candidatures;
DESCRIBE stages;
DESCRIBE documents;
DESCRIBE attestations;
DESCRIBE notifications;

-- 4. Nettoyer les données existantes (optionnel - décommenter si nécessaire)
-- SET FOREIGN_KEY_CHECKS = 0;
-- TRUNCATE TABLE attestations;
-- TRUNCATE TABLE stages;
-- TRUNCATE TABLE documents;
-- TRUNCATE TABLE candidatures;
-- TRUNCATE TABLE etudiants;
-- TRUNCATE TABLE notifications;
-- SET FOREIGN_KEY_CHECKS = 1;

-- 5. Insérer des étudiants de test
INSERT INTO etudiants (nom, prenom, email, telephone, ecole, niveau, moyenne, competences, created_at)
VALUES 
    ('Ben Ali', 'Fatma', 'fatma.benali@ensi.tn', '+216 20 123 456', 'ENSI', 'Master', 16.5, 'Java,Spring Boot,Angular,Docker,Kubernetes', CURDATE()),
    ('Trabelsi', 'Mohamed', 'mohamed.trabelsi@enit.tn', '+216 22 234 567', 'ENIT', 'Ingénieur', 15.8, 'Python,Django,React,PostgreSQL,AWS', CURDATE()),
    ('Gharbi', 'Amira', 'amira.gharbi@esprit.tn', '+216 24 345 678', 'ESPRIT', 'Licence', 14.2, 'JavaScript,Node.js,MongoDB,Express', CURDATE()),
    ('Mansour', 'Karim', 'karim.mansour@insat.tn', '+216 26 456 789', 'INSAT', 'Master', 17.1, 'C++,Qt,Linux,Embedded Systems', CURDATE()),
    ('Hamdi', 'Salma', 'salma.hamdi@ensi.tn', '+216 28 567 890', 'ENSI', 'Ingénieur', 15.3, 'Java,Spring,Microservices,Kafka,Redis', CURDATE());

-- 6. Vérifier les étudiants insérés
SELECT 
    id,
    CONCAT(prenom, ' ', nom) as nom_complet,
    email,
    ecole,
    niveau,
    moyenne,
    competences
FROM etudiants
ORDER BY moyenne DESC;

-- 7. Insérer des candidatures de test
INSERT INTO candidatures (etudiant_id, sujet_pfe, description, statut, score, date_depot, commentaire_rh)
VALUES 
    (1, 'Plateforme de Gestion des Stages avec IA', 
     'Développement d\'une application web intelligente pour automatiser la gestion des stages PFE avec scoring automatique des candidatures, workflow Camunda et GED Alfresco',
     'EN_COURS', 92.5, CURDATE(), 'Excellente candidature, compétences techniques très solides'),
    
    (2, 'Architecture Microservices pour E-commerce', 
     'Conception et implémentation d\'une architecture microservices complète avec Spring Cloud, Docker, Kubernetes et CI/CD',
     'ENTRETIEN', 88.3, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Bon profil, à convoquer pour entretien'),
    
    (3, 'Application Mobile de Gestion de Projet', 
     'Développement d\'une application mobile cross-platform avec React Native pour la gestion de projets agiles',
     'DEPOSEE', 75.8, DATE_SUB(CURDATE(), INTERVAL 2 DAY), NULL),
    
    (4, 'Système Embarqué pour IoT Industriel', 
     'Développement d\'un système embarqué temps réel pour la supervision d\'équipements industriels avec interface Qt',
     'ACCEPTEE', 95.2, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Candidature exceptionnelle, acceptée directement'),
    
    (5, 'Plateforme de Streaming avec Kafka', 
     'Architecture de streaming de données en temps réel avec Apache Kafka, Spring Boot et Redis',
     'EN_COURS', 86.7, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Compétences techniques intéressantes');

-- 8. Vérifier les candidatures avec les informations des étudiants
SELECT 
    c.id as candidature_id,
    CONCAT(e.prenom, ' ', e.nom) as etudiant,
    e.ecole,
    e.niveau,
    e.moyenne,
    c.sujet_pfe,
    c.statut,
    c.score,
    c.date_depot,
    DATEDIFF(CURDATE(), c.date_depot) as jours_depuis_depot
FROM candidatures c
JOIN etudiants e ON c.etudiant_id = e.id
ORDER BY c.score DESC;

-- 9. Insérer un stage pour la candidature acceptée
INSERT INTO stages (candidature_id, date_debut, date_fin, statut, sujet, superviseur_nom, superviseur_email, commentaires)
VALUES 
    (4, DATE_ADD(CURDATE(), INTERVAL 7 DAY), DATE_ADD(CURDATE(), INTERVAL 127 DAY), 
     'EN_COURS', 'Système Embarqué pour IoT Industriel',
     'Dr. Ahmed Bennour', 'ahmed.bennour@siga.tn', 
     'Stage de 4 mois sur le développement de systèmes embarqués temps réel');

-- 10. Vérifier les stages avec les candidatures et étudiants
SELECT 
    s.id as stage_id,
    CONCAT(e.prenom, ' ', e.nom) as stagiaire,
    s.sujet,
    s.date_debut,
    s.date_fin,
    DATEDIFF(s.date_fin, s.date_debut) as duree_jours,
    s.statut,
    s.superviseur_nom,
    c.statut as statut_candidature
FROM stages s
JOIN candidatures c ON s.candidature_id = c.id
JOIN etudiants e ON c.etudiant_id = e.id;

-- 11. Statistiques globales
SELECT 
    'Total Étudiants' as metrique, COUNT(*) as valeur FROM etudiants
UNION ALL
SELECT 
    'Total Candidatures' as metrique, COUNT(*) as valeur FROM candidatures
UNION ALL
SELECT 
    'Total Stages' as metrique, COUNT(*) as valeur FROM stages
UNION ALL
SELECT 
    'Candidatures Acceptées' as metrique, COUNT(*) as valeur FROM candidatures WHERE statut = 'ACCEPTEE'
UNION ALL
SELECT 
    'Candidatures en Cours' as metrique, COUNT(*) as valeur FROM candidatures WHERE statut = 'EN_COURS'
UNION ALL
SELECT 
    'Stages en Cours' as metrique, COUNT(*) as valeur FROM stages WHERE statut = 'EN_COURS';

-- 12. Répartition des candidatures par statut
SELECT 
    statut,
    COUNT(*) as nombre,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM candidatures), 2) as pourcentage
FROM candidatures
GROUP BY statut
ORDER BY nombre DESC;

-- 13. Répartition des étudiants par école
SELECT 
    ecole,
    COUNT(*) as nombre_etudiants,
    ROUND(AVG(moyenne), 2) as moyenne_generale
FROM etudiants
GROUP BY ecole
ORDER BY moyenne_generale DESC;

-- 14. Top 5 des candidatures avec les meilleurs scores
SELECT 
    CONCAT(e.prenom, ' ', e.nom) as etudiant,
    e.ecole,
    c.sujet_pfe,
    c.score,
    c.statut
FROM candidatures c
JOIN etudiants e ON c.etudiant_id = e.id
WHERE c.score IS NOT NULL
ORDER BY c.score DESC
LIMIT 5;

-- 15. Candidatures récentes (derniers 7 jours)
SELECT 
    CONCAT(e.prenom, ' ', e.nom) as etudiant,
    c.sujet_pfe,
    c.date_depot,
    DATEDIFF(CURDATE(), c.date_depot) as jours_depuis_depot,
    c.statut
FROM candidatures c
JOIN etudiants e ON c.etudiant_id = e.id
WHERE c.date_depot >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
ORDER BY c.date_depot DESC;

-- 16. Vérifier l'intégrité référentielle
-- Candidatures sans étudiant (ne devrait rien retourner)
SELECT 'Candidatures orphelines' as probleme, COUNT(*) as nombre
FROM candidatures c
LEFT JOIN etudiants e ON c.etudiant_id = e.id
WHERE e.id IS NULL;

-- Stages sans candidature (ne devrait rien retourner)
SELECT 'Stages orphelins' as probleme, COUNT(*) as nombre
FROM stages s
LEFT JOIN candidatures c ON s.candidature_id = c.id
WHERE c.id IS NULL;

-- 17. Afficher les compétences les plus demandées
SELECT 
    TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(competences, ',', n.n), ',', -1)) as competence,
    COUNT(*) as nombre_etudiants
FROM etudiants
CROSS JOIN (
    SELECT 1 as n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL 
    SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
) n
WHERE CHAR_LENGTH(competences) - CHAR_LENGTH(REPLACE(competences, ',', '')) >= n.n - 1
GROUP BY competence
ORDER BY nombre_etudiants DESC
LIMIT 10;

-- 18. Résumé final
SELECT '========================================' as '';
SELECT 'RÉSUMÉ DES TESTS' as '';
SELECT '========================================' as '';
SELECT CONCAT('Étudiants insérés: ', COUNT(*)) as resultat FROM etudiants;
SELECT CONCAT('Candidatures insérées: ', COUNT(*)) as resultat FROM candidatures;
SELECT CONCAT('Stages insérés: ', COUNT(*)) as resultat FROM stages;
SELECT '========================================' as '';
SELECT '✅ Tests terminés avec succès!' as '';
SELECT '========================================' as '';



