package com.siga.internshipflow.service;

import com.siga.internshipflow.dto.CandidatureRequest;
import com.siga.internshipflow.dto.AiScoringResponse;
import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Candidature.StatutCandidature;
import com.siga.internshipflow.model.Etudiant;
import com.siga.internshipflow.repository.CandidatureRepository;
import com.siga.internshipflow.repository.EtudiantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CandidatureService {

    private final CandidatureRepository candidatureRepository;
    private final EtudiantRepository etudiantRepository;
    private final WorkflowService workflowService;
    private final AiPredictionService aiPredictionService;

    public CandidatureService(CandidatureRepository candidatureRepository,
                              EtudiantRepository etudiantRepository,
                              WorkflowService workflowService,
                              AiPredictionService aiPredictionService) {
        this.candidatureRepository = candidatureRepository;
        this.etudiantRepository = etudiantRepository;
        this.workflowService = workflowService;
        this.aiPredictionService = aiPredictionService;
    }

    public Candidature create(CandidatureRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Requete candidature invalide");
        }

        Etudiant etudiant;
        if (request.etudiantId() != null) {
            etudiant = etudiantRepository.findById(request.etudiantId())
                    .orElseThrow(() -> new IllegalArgumentException("Etudiant introuvable"));
        } else if (request.etudiantEmail() != null && !request.etudiantEmail().isBlank()) {
            etudiant = etudiantRepository.findByEmail(request.etudiantEmail())
                    .orElseThrow(() -> new IllegalArgumentException("Etudiant introuvable"));
        } else {
            throw new IllegalArgumentException("Identifiant etudiant manquant");
        }

        return createForStudent(request, etudiant);
    }

    public Candidature createForCurrentStudent(CandidatureRequest request, String email, String keycloakId) {
        if (request == null) {
            throw new IllegalArgumentException("Requete candidature invalide");
        }
        Etudiant etudiant = resolveCurrentStudent(email, keycloakId);
        return createForStudent(request, etudiant);
    }

    @Transactional(readOnly = true)
    public List<Candidature> findAll() {
        return candidatureRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Candidature> findByStatut(StatutCandidature statut) {
        if (statut == null) {
            throw new IllegalArgumentException("Statut manquant");
        }
        return candidatureRepository.findByStatut(statut);
    }

    @Transactional(readOnly = true)
    public List<Candidature> findMine(String email, String keycloakId) {
        Etudiant etudiant = resolveCurrentStudent(email, keycloakId);
        return candidatureRepository.findByEtudiantIdOrderByDateDepotDesc(etudiant.getId());
    }

    @Transactional(readOnly = true)
    public List<Candidature> findMineOrEmpty(String email, String keycloakId) {
        Etudiant etudiant = resolveCurrentStudentOptional(email, keycloakId).orElse(null);
        if (etudiant == null) {
            return List.of();
        }
        return candidatureRepository.findByEtudiantIdOrderByDateDepotDesc(etudiant.getId());
    }

    @Transactional(readOnly = true)
    public Candidature findById(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Identifiant candidature manquant");
        }
        return candidatureRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Candidature introuvable"));
    }

    public Candidature updateStatut(Long id, StatutCandidature statut, String commentaireRH) {
        if (id == null) {
            throw new IllegalArgumentException("Identifiant candidature manquant");
        }
        if (statut == null) {
            throw new IllegalArgumentException("Statut manquant");
        }
        Candidature candidature = findById(id);
        candidature.setStatut(statut);
        if (commentaireRH != null) {
            candidature.setCommentaireRH(commentaireRH);
        }
        if (statut == StatutCandidature.ENTRETIEN) {
            candidature.setDateEntretien(
                    candidature.getDateEntretien() != null ? candidature.getDateEntretien() : java.time.LocalDate.now()
            );
            candidature.setDateValidation(null);
        } else {
            candidature.setDateEntretien(null);
        }

        if (statut == StatutCandidature.ACCEPTEE) {
            candidature.setDateValidation(java.time.LocalDate.now());
        } else {
            candidature.setDateValidation(null);
        }
        return candidatureRepository.save(candidature);
    }

    @Transactional(readOnly = true)
    public AiScoringResponse analyzeWithAi(Long id) {
        Candidature candidature = findById(id);
        return aiPredictionService.scoreCandidate(
                candidature.getEtudiant(),
                candidature.getSujetPFE(),
                candidature.getDescription()
        );
    }

    private Candidature createForStudent(CandidatureRequest request, Etudiant etudiant) {
        Candidature candidature = new Candidature();
        candidature.setEtudiant(etudiant);
        if (request.sujetPFE() == null || request.sujetPFE().isBlank()) {
            throw new IllegalArgumentException("Sujet PFE manquant");
        }
        candidature.setSujetPFE(request.sujetPFE());
        candidature.setDescription(request.description());
        candidature.setStatut(StatutCandidature.DEPOSEE);
        candidature.setScore(aiPredictionService.scoreCandidate(
                etudiant,
                request.sujetPFE(),
                request.description()
        ).score());
        Candidature saved = candidatureRepository.save(candidature);
        workflowService.startCandidatureProcess(saved);
        return saved;
    }

    private Etudiant resolveCurrentStudent(String email, String keycloakId) {
        return resolveCurrentStudentOptional(email, keycloakId)
                .orElseThrow(() -> new IllegalArgumentException("Vous devez d'abord creer votre compte etudiant"));
    }

    private java.util.Optional<Etudiant> resolveCurrentStudentOptional(String email, String keycloakId) {
        if (keycloakId != null && !keycloakId.isBlank()) {
            var byKeycloak = etudiantRepository.findByKeycloakId(keycloakId);
            if (byKeycloak.isPresent()) {
                return byKeycloak;
            }
        }

        return etudiantRepository.findByEmail(email);
    }
}
