package com.siga.internshipflow.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "documents")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "candidature_id", nullable = false)
    @JsonIgnore
    private Candidature candidature;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private TypeDocument type;

    @Column(name = "alfresco_id")
    private String alfrescoId; // ID du document dans Alfresco

    @Column(name = "alfresco_path")
    private String alfrescoPath;

    @Column(name = "date_upload")
    private LocalDateTime dateUpload;

    private Long taille; // Taille en bytes

    @Column(name = "content_type")
    private String contentType;

    @PrePersist
    protected void onCreate() {
        dateUpload = LocalDateTime.now();
    }

    public enum TypeDocument {
        CV,
        LETTRE_MOTIVATION,
        CONVENTION,
        RAPPORT,
        PRESENTATION,
        ATTESTATION,
        AUTRE
    }
}
