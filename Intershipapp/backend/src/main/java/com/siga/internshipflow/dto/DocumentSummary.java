package com.siga.internshipflow.dto;

import com.siga.internshipflow.model.Document;

import java.time.LocalDateTime;

public record DocumentSummary(
        Long id,
        Long candidatureId,
        String nom,
        Document.TypeDocument type,
        String etudiantNom,
        String etudiantPrenom,
        String etudiantEmail,
        String ecole,
        String sujetPFE,
        LocalDateTime dateUpload,
        Long taille,
        String contentType
) {
}
