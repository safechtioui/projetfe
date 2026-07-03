package com.siga.internshipflow.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(name = "stages")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Stage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "candidature_id", nullable = false)
    @JsonIgnoreProperties({"etudiant", "documents", "stage"})
    private Candidature candidature;

    @Column(name = "date_debut")
    private LocalDate dateDebut;

    @Column(name = "date_fin")
    private LocalDate dateFin;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private StatutStage statut = StatutStage.EN_COURS;

    @Column(length = 2000)
    private String sujet;

    @Column(name = "type_stage")
    @Enumerated(EnumType.STRING)
    private TypeStage typeStage = TypeStage.PFE;

    @Column(name = "superviseur_nom")
    private String superviseurNom;

    @Column(name = "superviseur_email")
    private String superviseurEmail;

    @Column(length = 2000)
    private String commentaires;

    @OneToOne(mappedBy = "stage", cascade = CascadeType.ALL)
    @JsonIgnoreProperties({"stage"})
    private Attestation attestation;

    public enum StatutStage {
        EN_COURS,
        TERMINE,
        ABANDONNE
    }

    public enum TypeStage {
        PFE,
        OUVRIER,
        TECHNICIEN,
        ETE
    }
}
