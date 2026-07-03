package com.siga.internshipflow.service;

import com.siga.internshipflow.dto.DocumentSummary;
import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Document;
import com.siga.internshipflow.model.Etudiant;
import com.siga.internshipflow.repository.CandidatureRepository;
import com.siga.internshipflow.repository.DocumentRepository;
import com.siga.internshipflow.repository.EtudiantRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final CandidatureRepository candidatureRepository;
    private final EtudiantRepository etudiantRepository;
    private final DocumentStorageService storageService;

    public DocumentService(DocumentRepository documentRepository,
                           CandidatureRepository candidatureRepository,
                           EtudiantRepository etudiantRepository,
                           DocumentStorageService storageService) {
        this.documentRepository = documentRepository;
        this.candidatureRepository = candidatureRepository;
        this.etudiantRepository = etudiantRepository;
        this.storageService = storageService;
    }

    public DocumentSummary uploadForCurrentStudent(Long candidatureId,
                                                   Document.TypeDocument type,
                                                   MultipartFile file,
                                                   String email,
                                                   String keycloakId) {
        Candidature candidature = resolveStudentOwnedCandidature(candidatureId, email, keycloakId);
        return saveDocument(candidature, type, file);
    }

    public DocumentSummary uploadForStaff(Long candidatureId,
                                          Document.TypeDocument type,
                                          MultipartFile file) {
        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new IllegalArgumentException("Candidature introuvable"));
        return saveDocument(candidature, type, file);
    }

    @Transactional(readOnly = true)
    public List<DocumentSummary> listByCandidature(Long candidatureId) {
        return documentRepository.findByCandidatureIdOrderByDateUploadDesc(candidatureId).stream()
                .map(document -> toSummary(document))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DocumentSummary> listMineByCandidature(Long candidatureId, String email, String keycloakId) {
        resolveStudentOwnedCandidature(candidatureId, email, keycloakId);
        return listByCandidature(candidatureId);
    }

    @Transactional(readOnly = true)
    public List<DocumentSummary> searchForStaff(String query,
                                                Document.TypeDocument type,
                                                String dateFrom,
                                                String dateTo) {
        String normalized = normalize(query);
        java.time.LocalDateTime start = parseStart(dateFrom);
        java.time.LocalDateTime end = parseEnd(dateTo);

        return documentRepository.findAll().stream()
                .filter(document -> type == null || document.getType() == type)
                .filter(document -> start == null || (document.getDateUpload() != null && !document.getDateUpload().isBefore(start)))
                .filter(document -> end == null || (document.getDateUpload() != null && !document.getDateUpload().isAfter(end)))
                .filter(document -> matches(document, normalized))
                .sorted((a, b) -> {
                    java.time.LocalDateTime da = a.getDateUpload();
                    java.time.LocalDateTime db = b.getDateUpload();
                    if (da == null && db == null) return 0;
                    if (da == null) return 1;
                    if (db == null) return -1;
                    return db.compareTo(da);
                })
                .map(document -> toSummary(document))
                .toList();
    }

    @Transactional(readOnly = true)
    public StoredResource downloadForStaff(Long documentId) {
        Document document = findById(documentId);
        return toStoredResource(document);
    }

    @Transactional(readOnly = true)
    public StoredResource downloadForCurrentStudent(Long documentId, String email, String keycloakId) {
        Document document = findById(documentId);
        Long candidatureId = document.getCandidature() != null ? document.getCandidature().getId() : null;
        resolveStudentOwnedCandidature(candidatureId, email, keycloakId);
        return toStoredResource(document);
    }

    private DocumentSummary saveDocument(Candidature candidature,
                                         Document.TypeDocument type,
                                         MultipartFile file) {
        if (type == null) {
            throw new IllegalArgumentException("Type de document manquant");
        }

        DocumentStorageService.StoredDocument stored = storageService.store(
                candidature.getId(),
                type.name(),
                file
        );

        Document document = new Document();
        document.setCandidature(candidature);
        document.setNom(stored.originalName());
        document.setType(type);
        document.setAlfrescoId(stored.storageId());
        document.setAlfrescoPath(stored.storagePath());
        document.setTaille(stored.size());
        document.setContentType(stored.contentType());

        return toSummary(documentRepository.save(document));
    }

    private StoredResource toStoredResource(Document document) {
        DocumentStorageService.StoredContent stored = storageService.read(
                new DocumentStorageService.StoredDocument(
                        document.getAlfrescoId(),
                        document.getAlfrescoPath(),
                        document.getNom(),
                        document.getContentType(),
                        document.getTaille() != null ? document.getTaille() : 0L,
                        isRemoteDocument(document)
                ),
                document.getNom(),
                document.getContentType()
        );
        return new StoredResource(stored.resource(), stored.fileName(), stored.contentType());
    }

    private Candidature resolveStudentOwnedCandidature(Long candidatureId, String email, String keycloakId) {
        if (candidatureId == null) {
            throw new IllegalArgumentException("Candidature introuvable");
        }

        Etudiant etudiant = resolveCurrentStudent(email, keycloakId);
        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new IllegalArgumentException("Candidature introuvable"));

        if (candidature.getEtudiant() == null || !etudiant.getId().equals(candidature.getEtudiant().getId())) {
            throw new IllegalArgumentException("Cette candidature ne vous appartient pas");
        }
        return candidature;
    }

    private Etudiant resolveCurrentStudent(String email, String keycloakId) {
        if (keycloakId != null && !keycloakId.isBlank()) {
            var byKeycloak = etudiantRepository.findByKeycloakId(keycloakId);
            if (byKeycloak.isPresent()) {
                return byKeycloak.get();
            }
        }

        return etudiantRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Compte etudiant introuvable"));
    }

    private Document findById(Long documentId) {
        if (documentId == null) {
            throw new IllegalArgumentException("Document introuvable");
        }
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document introuvable"));
    }

    private DocumentSummary toSummary(Document document) {
        Candidature candidature = document.getCandidature();
        Etudiant etudiant = candidature != null ? candidature.getEtudiant() : null;
        return new DocumentSummary(
                document.getId(),
                candidature != null ? candidature.getId() : null,
                document.getNom(),
                document.getType(),
                etudiant != null ? etudiant.getNom() : null,
                etudiant != null ? etudiant.getPrenom() : null,
                etudiant != null ? etudiant.getEmail() : null,
                etudiant != null ? etudiant.getEcole() : null,
                candidature != null ? candidature.getSujetPFE() : null,
                document.getDateUpload(),
                document.getTaille(),
                document.getContentType()
        );
    }

    public record StoredResource(Resource resource, String fileName, String contentType) {
    }

    private boolean isRemoteDocument(Document document) {
        String path = document.getAlfrescoPath();
        return path != null && !path.isBlank() && !path.startsWith(".") && !path.contains(":\\") && !path.startsWith("/");
    }

    private boolean matches(Document document, String query) {
        if (query == null || query.isBlank()) {
            return true;
        }
        Candidature candidature = document.getCandidature();
        Etudiant etudiant = candidature != null ? candidature.getEtudiant() : null;
        return contains(document.getNom(), query)
                || contains(document.getType() != null ? document.getType().name() : null, query)
                || contains(candidature != null ? candidature.getSujetPFE() : null, query)
                || contains(etudiant != null ? etudiant.getNom() : null, query)
                || contains(etudiant != null ? etudiant.getPrenom() : null, query)
                || contains(etudiant != null ? etudiant.getEmail() : null, query)
                || contains(etudiant != null ? etudiant.getEcole() : null, query);
    }

    private boolean contains(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private java.time.LocalDateTime parseStart(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return java.time.LocalDate.parse(value).atStartOfDay();
    }

    private java.time.LocalDateTime parseEnd(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return java.time.LocalDate.parse(value).atTime(23, 59, 59);
    }
}
