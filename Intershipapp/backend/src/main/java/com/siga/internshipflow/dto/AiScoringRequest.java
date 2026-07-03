package com.siga.internshipflow.dto;

public record AiScoringRequest(
        Double moyenne,
        String niveau,
        String ecole,
        String competences,
        String sujetPfe,
        String description
) {
}
