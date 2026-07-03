package com.siga.internshipflow.controller;

import com.siga.internshipflow.dto.EtudiantRequest;
import com.siga.internshipflow.model.Etudiant;
import com.siga.internshipflow.service.EtudiantService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/etudiants")
@Validated
public class EtudiantController {

    private final EtudiantService etudiantService;

    public EtudiantController(EtudiantService etudiantService) {
        this.etudiantService = etudiantService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Etudiant> create(@RequestBody @Validated EtudiantRequest request) {
        Etudiant created = etudiantService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<Etudiant> list() {
        return etudiantService.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public Etudiant get(@PathVariable Long id) {
        return etudiantService.findById(id);
    }

    @PostMapping("/me")
    @PreAuthorize("hasRole('ETUDIANT')")
    public ResponseEntity<Etudiant> createMyProfile(@AuthenticationPrincipal Jwt jwt,
                                                    @RequestBody @Validated EtudiantRequest request) {
        Etudiant created = etudiantService.createForCurrentUser(
                request,
                currentEmail(jwt),
                jwt.getSubject()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('ETUDIANT')")
    public ResponseEntity<Etudiant> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        return etudiantService.findCurrentProfileOptional(currentEmail(jwt), jwt.getSubject())
                .map(etudiant -> ResponseEntity.ok(etudiant))
                .orElseGet(() -> ResponseEntity.noContent().build());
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
}
