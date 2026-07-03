package com.siga.internshipflow.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "candidatures")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Candidature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "etudiant_id", nullable = false)
    @JsonIgnoreProperties({"candidatures"})
    private Etudiant etudiant;

    @Column(nullable = false)
    private String sujetPFE;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private StatutCandidature statut = StatutCandidature.DEPOSEE;

    private Double score; // Score calculé par l'IA

    @Column(name = "date_depot")
    private LocalDate dateDepot;

    @Column(name = "date_validation")
    private LocalDate dateValidation;

    @Column(name = "date_entretien")
    private LocalDate dateEntretien;

    @Column(length = 1000)
    private String commentaireRH;

    @Column(name = "process_instance_id")
    private String processInstanceId; // ID du workflow Camunda

    @OneToMany(mappedBy = "candidature", cascade = CascadeType.ALL)
    @JsonIgnore
    private List<Document> documents = new ArrayList<>();

    @OneToOne(mappedBy = "candidature", cascade = CascadeType.ALL)
    @JsonIgnoreProperties({"candidature", "attestation"})
    private Stage stage;

    @PrePersist
    protected void onCreate() {
        dateDepot = LocalDate.now();
    }

    public enum StatutCandidature {
        DEPOSEE,
        EN_ATTENTE,
        EN_COURS,
        ENTRETIEN,
        ACCEPTEE,
        REJETEE,
        EN_STAGE,
        TERMINEE,
        ATTESTEE
    }
}
