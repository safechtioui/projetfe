package com.siga.internshipflow.service;

import com.siga.internshipflow.dto.AiScoringRequest;
import com.siga.internshipflow.dto.AiScoringResponse;
import com.siga.internshipflow.model.Etudiant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.List;

@Service
public class AiPredictionService {

    private static final Logger log = LoggerFactory.getLogger(AiPredictionService.class);

    private final WebClient webClient;
    private final AiScoringService fallbackScoringService;
    private final boolean enabled;

    public AiPredictionService(WebClient.Builder webClientBuilder,
                               AiScoringService fallbackScoringService,
                               @Value("${app.ai.enabled:false}") boolean enabled,
                               @Value("${app.ai.url:http://localhost:8090}") String aiBaseUrl) {
        this.webClient = webClientBuilder.baseUrl(aiBaseUrl).build();
        this.fallbackScoringService = fallbackScoringService;
        this.enabled = enabled;
    }

    public AiScoringResponse scoreCandidate(Etudiant etudiant, String sujetPfe, String description) {
        Etudiant safeEtudiant = sanitizeStudent(etudiant);
        if (enabled) {
            try {
                AiScoringResponse response = webClient.post()
                        .uri("/predict")
                        .contentType(MediaType.APPLICATION_JSON)
                        .bodyValue(new AiScoringRequest(
                                safeEtudiant.getMoyenne(),
                                safeEtudiant.getNiveau(),
                                safeEtudiant.getEcole(),
                                safeEtudiant.getCompetences(),
                                sujetPfe,
                                description
                        ))
                        .retrieve()
                        .bodyToMono(AiScoringResponse.class)
                        .block(Duration.ofSeconds(5));

                if (response != null && response.score() != null) {
                    return response;
                }
            } catch (Exception exception) {
                log.warn("Service IA indisponible, bascule vers le scoring de secours: {}", exception.getMessage());
            }
        }

        double fallbackScore = fallbackScoringService.calculateScore(safeEtudiant, sujetPfe, description);
        return new AiScoringResponse(
                fallbackScore,
                0.45,
                fallbackScore >= 75 ? "FORT_POTENTIEL" : fallbackScore >= 55 ? "MOYEN_POTENTIEL" : "A_REVOIR",
                List.of("Mode secours actif: score calcule par les regles metier internes"),
                "rule-fallback",
                "rules-v1"
        );
    }

    private Etudiant sanitizeStudent(Etudiant etudiant) {
        if (etudiant != null) {
            return etudiant;
        }

        Etudiant safe = new Etudiant();
        safe.setNom("");
        safe.setPrenom("");
        safe.setEmail("");
        safe.setTelephone("");
        safe.setEcole("");
        safe.setNiveau("");
        safe.setCompetences("");
        safe.setMoyenne(0.0);
        return safe;
    }
}
