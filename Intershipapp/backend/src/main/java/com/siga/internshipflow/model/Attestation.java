package com.siga.internshipflow.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "attestations")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Attestation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "stage_id", nullable = false)
    @JsonIgnoreProperties({"candidature", "attestation"})
    private Stage stage;

    @Column(name = "date_generation")
    private LocalDateTime dateGeneration;

    @Column(name = "pdf_path")
    private String pdfPath;

    @Column(name = "alfresco_id")
    private String alfrescoId;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private TypeAttestation type = TypeAttestation.STAGE;

    @PrePersist
    protected void onCreate() {
        dateGeneration = LocalDateTime.now();
    }

    public enum TypeAttestation {
        STAGE,
        PRESENCE,
        REUSSITE
    }
}
