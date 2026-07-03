package com.siga.internshipflow.model;

import java.time.LocalDateTime;
import java.time.ZoneId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String destinataire; // Email ou Keycloak ID

    @Column(nullable = false, length = 500)
    private String message;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private TypeNotification type;

    @Column(name = "date_envoi")
    private LocalDateTime dateEnvoi;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private Boolean lu = false;

    @Column(name = "candidature_id")
    private Long candidatureId;

    @PrePersist
    protected void onCreate() {
        dateEnvoi = LocalDateTime.now(ZoneId.systemDefault());
    }

    public enum TypeNotification {
        NOUVELLE_CANDIDATURE,
        VALIDATION_RH,
        ENTRETIEN_PLANIFIE,
        CANDIDATURE_ACCEPTEE,
        CANDIDATURE_REJETEE,
        STAGE_DEMARRE,
        RAPPORT_DEPOSE,
        ATTESTATION_GENEREE
    }
}
