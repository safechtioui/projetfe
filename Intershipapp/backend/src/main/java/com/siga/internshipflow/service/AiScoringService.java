package com.siga.internshipflow.service;

import com.siga.internshipflow.model.Etudiant;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AiScoringService {

    private static final Set<String> HIGH_VALUE_SKILLS = Set.of(
            "java", "spring", "spring boot", "angular", "typescript", "javascript",
            "sql", "mysql", "mariadb", "docker", "git", "camunda", "rest",
            "api", "microservices", "linux", "python", "machine learning"
    );

    private static final List<String> ENGINEERING_SCHOOLS = List.of(
            "ingenieur", "engineering", "polytech", "ensi", "supcom", "esprit"
    );

    public double calculateScore(Etudiant etudiant, String sujetPfe, String description) {
        double score = 0;

        score += scoreFromAverage(etudiant.getMoyenne());
        score += scoreFromLevel(etudiant.getNiveau());
        score += scoreFromProfileCompleteness(etudiant);
        score += scoreFromSchool(etudiant.getEcole());
        score += scoreFromSkills(etudiant.getCompetences(), sujetPfe, description);

        return Math.max(0, Math.min(100, Math.round(score * 10.0) / 10.0));
    }

    private double scoreFromAverage(Double moyenne) {
        if (moyenne == null) {
            return 0;
        }
        return Math.min(40, Math.max(0, (moyenne / 20.0) * 40.0));
    }

    private double scoreFromLevel(String niveau) {
        String normalized = normalize(niveau);
        if (normalized.contains("ingenieur")) return 15;
        if (normalized.contains("master")) return 13;
        if (normalized.contains("pfe")) return 12;
        if (normalized.contains("licence")) return 9;
        return 6;
    }

    private double scoreFromProfileCompleteness(Etudiant etudiant) {
        double score = 0;
        if (hasText(etudiant.getTelephone())) score += 3;
        if (hasText(etudiant.getEcole())) score += 3;
        if (hasText(etudiant.getNiveau())) score += 3;
        if (hasText(etudiant.getCompetences())) score += 6;
        return score;
    }

    private double scoreFromSchool(String ecole) {
        String normalized = normalize(ecole);
        return ENGINEERING_SCHOOLS.stream().anyMatch(school -> normalized.contains(school)) ? 8 : 3;
    }

    private double scoreFromSkills(String competences, String sujetPfe, String description) {
        String normalizedSkills = normalize(competences);
        String normalizedSubject = normalize(sujetPfe + " " + description);

        double skillScore = HIGH_VALUE_SKILLS.stream()
                .filter(skill -> normalizedSkills.contains(skill))
                .count() * 2.5;

        double subjectAlignment = HIGH_VALUE_SKILLS.stream()
                .filter(skill -> normalizedSkills.contains(skill) && normalizedSubject.contains(skill))
                .count() * 3.0;

        return Math.min(29, skillScore + subjectAlignment);
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return normalized.toLowerCase(Locale.ROOT);
    }
}
