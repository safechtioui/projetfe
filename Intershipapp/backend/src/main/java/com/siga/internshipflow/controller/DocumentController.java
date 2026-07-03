package com.siga.internshipflow.controller;

import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.siga.internshipflow.dto.DocumentSummary;
import com.siga.internshipflow.model.Document;
import com.siga.internshipflow.service.DocumentService;

@RestController
@RequestMapping("/documents")
public class DocumentController {

    private static final String ETUDIANT_ROLE = "ETUDIANT";

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostMapping(
            value = "/candidatures/{candidatureId}/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    @PreAuthorize("hasAnyRole('ETUDIANT','RH','ADMIN')")
    public DocumentSummary upload(@PathVariable Long candidatureId,
                                  @RequestParam Document.TypeDocument type,
                                  @RequestParam("file") MultipartFile file,
                                  @AuthenticationPrincipal Jwt jwt) {
        if (jwt != null && hasRole(jwt, ETUDIANT_ROLE)) {
            return documentService.uploadForCurrentStudent(
                    candidatureId,
                    type,
                    file,
                    currentEmail(jwt),
                    jwt.getSubject()
            );
        }
        return documentService.uploadForStaff(candidatureId, type, file);
    }

    @GetMapping("/candidatures/{candidatureId}")
    @PreAuthorize("hasAnyRole('ETUDIANT','RH','ADMIN')")
    public List<DocumentSummary> listByCandidature(@PathVariable Long candidatureId,
                                                   @AuthenticationPrincipal Jwt jwt) {
        if (jwt != null && hasRole(jwt, ETUDIANT_ROLE)) {
            return documentService.listMineByCandidature(candidatureId, currentEmail(jwt), jwt.getSubject());
        }
        return documentService.listByCandidature(candidatureId);
    }

    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<DocumentSummary> search(@RequestParam(required = false) String query,
                                        @RequestParam(required = false) Document.TypeDocument type,
                                        @RequestParam(required = false) String dateFrom,
                                        @RequestParam(required = false) String dateTo) {
        return documentService.searchForStaff(query, type, dateFrom, dateTo);
    }

    @GetMapping("/{id}/download")
    @PreAuthorize("hasAnyRole('ETUDIANT','RH','ADMIN')")
    public ResponseEntity<Resource> download(@PathVariable Long id,
                                             @AuthenticationPrincipal Jwt jwt) {
        DocumentService.StoredResource stored = (jwt != null && hasRole(jwt, ETUDIANT_ROLE))
                ? documentService.downloadForCurrentStudent(id, currentEmail(jwt), jwt.getSubject())
                : documentService.downloadForStaff(id);

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (stored.contentType() != null && !stored.contentType().isBlank()) {
            try {
                mediaType = MediaType.parseMediaType(stored.contentType());
            } catch (IllegalArgumentException ignored) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + stored.fileName() + "\"")
                .body(stored.resource());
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
        if (realmAccess instanceof java.util.Map<?, ?> map) {
            Object roles = map.get("roles");
            if (roles instanceof java.util.Collection<?> collection) {
                return collection.contains(role);
            }
        }
        return false;
    }
}
