package com.siga.internshipflow.controller;

import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.siga.internshipflow.dto.AiScoringResponse;
import com.siga.internshipflow.dto.CandidatureRequest;
import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Candidature.StatutCandidature;
import com.siga.internshipflow.service.CandidatureService;

@RestController
@RequestMapping("/candidatures")
@Validated
public class CandidatureController {

    private final CandidatureService candidatureService;

    public CandidatureController(CandidatureService candidatureService) {
        this.candidatureService = candidatureService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ETUDIANT','RH','ADMIN')")
    public ResponseEntity<Candidature> create(@AuthenticationPrincipal Jwt jwt,
                                              @RequestBody @Validated CandidatureRequest request) {
        Candidature created;
        if (jwt != null && hasRole(jwt, "ETUDIANT")) {
            created = candidatureService.createForCurrentStudent(request, currentEmail(jwt), jwt.getSubject());
        } else {
            created = candidatureService.create(request);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ETUDIANT')")
    public List<Candidature> myCandidatures(@AuthenticationPrincipal Jwt jwt) {
        return candidatureService.findMineOrEmpty(currentEmail(jwt), jwt.getSubject());
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<Candidature> list(@RequestParam(name = "statut", required = false) StatutCandidature statut) {
        if (statut != null) {
            return candidatureService.findByStatut(statut);
        }
        return candidatureService.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public Candidature get(@PathVariable Long id) {
        return candidatureService.findById(id);
    }

    @GetMapping("/{id}/ai-analysis")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public AiScoringResponse aiAnalysis(@PathVariable Long id) {
        return candidatureService.analyzeWithAi(id);
    }

    @PatchMapping("/{id}/statut")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public Candidature updateStatut(@PathVariable Long id,
                                    @RequestParam StatutCandidature statut,
                                    @RequestParam(required = false) String commentaireRH) {
        return candidatureService.updateStatut(id, statut, commentaireRH);
    }

    private String currentEmail(Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = jwt.getClaimAsString("preferred_username");
        }
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email utilisateur introuvable dans le token");
        }
        return email;
    }

    private boolean hasRole(Jwt jwt, String role) {
        Object realmAccess = jwt.getClaim("realm_access");
        if (realmAccess instanceof Map<?, ?> map) {
            Object roles = map.get("roles");
            if (roles instanceof Collection<?> collection) {
                return collection.contains(role);
            }
        }
        return false;
    }
}
