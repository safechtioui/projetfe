package com.siga.internshipflow.service;

import com.siga.internshipflow.dto.EtudiantRequest;
import com.siga.internshipflow.model.Etudiant;
import com.siga.internshipflow.repository.EtudiantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class EtudiantService {

    private final EtudiantRepository etudiantRepository;

    public EtudiantService(EtudiantRepository etudiantRepository) {
        this.etudiantRepository = etudiantRepository;
    }

    public Etudiant create(EtudiantRequest request) {
        return createInternal(request, request.email(), null, false);
    }

    public Etudiant createForCurrentUser(EtudiantRequest request, String email, String keycloakId) {
        if (request == null) {
            throw new IllegalArgumentException("Requete etudiant invalide");
        }
        validateRequest(request, email);

        Optional<Etudiant> existing = findCurrentProfileOptional(email, keycloakId);
        if (existing.isPresent()) {
            Etudiant etudiant = existing.get();
            applyRequest(etudiant, request, email, keycloakId, true);
            return etudiantRepository.save(etudiant);
        }

        return createInternal(request, email, keycloakId, true);
    }

    @Transactional(readOnly = true)
    public List<Etudiant> findAll() {
        return etudiantRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Etudiant findById(Long id) {
        return etudiantRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Etudiant introuvable"));
    }

    @Transactional(readOnly = true)
    public Etudiant findCurrentProfile(String email, String keycloakId) {
        return findCurrentProfileOptional(email, keycloakId)
                .orElseThrow(() -> new IllegalArgumentException("Profil etudiant introuvable"));
    }

    @Transactional(readOnly = true)
    public Optional<Etudiant> findCurrentProfileOptional(String email, String keycloakId) {
        if (keycloakId != null && !keycloakId.isBlank()) {
            var byKeycloak = etudiantRepository.findByKeycloakId(keycloakId);
            if (byKeycloak.isPresent()) {
                return byKeycloak;
            }
        }

        return etudiantRepository.findByEmail(email);
    }

    private Etudiant createInternal(EtudiantRequest request, String email, String keycloakId, boolean attachKeycloakId) {
        if (request == null) {
            throw new IllegalArgumentException("Requete etudiant invalide");
        }
        validateRequest(request, email);

        etudiantRepository.findByEmail(email).ifPresent(existing -> {
            throw new IllegalArgumentException("Etudiant deja enregistre avec cet email");
        });

        Etudiant etudiant = new Etudiant();
        applyRequest(etudiant, request, email, keycloakId, attachKeycloakId);
        return etudiantRepository.save(etudiant);
    }

    private void validateRequest(EtudiantRequest request, String email) {
        requireText(email, "Email manquant");
        requireText(request.nom(), "Nom manquant");
        requireText(request.prenom(), "Prenom manquant");
        requireText(request.telephone(), "Telephone manquant");
        requireText(request.ecole(), "Ecole manquante");
        requireText(request.niveau(), "Niveau manquant");

        if (request.moyenne() == null) {
            throw new IllegalArgumentException("Moyenne manquante");
        }
        if (request.moyenne() < 0 || request.moyenne() > 20) {
            throw new IllegalArgumentException("Moyenne invalide (0 - 20)");
        }
    }

    private void applyRequest(Etudiant etudiant,
                              EtudiantRequest request,
                              String email,
                              String keycloakId,
                              boolean attachKeycloakId) {
        etudiant.setNom(request.nom());
        etudiant.setPrenom(request.prenom());
        etudiant.setEmail(email);
        etudiant.setTelephone(request.telephone());
        etudiant.setEcole(request.ecole());
        etudiant.setNiveau(request.niveau());
        etudiant.setMoyenne(request.moyenne());
        etudiant.setCompetences(request.competences());
        if (attachKeycloakId) {
            etudiant.setKeycloakId(keycloakId);
        }
    }

    private void requireText(String value, String message) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException(message);
        }
    }
}
