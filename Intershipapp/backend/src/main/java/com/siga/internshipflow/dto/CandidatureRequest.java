package com.siga.internshipflow.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record CandidatureRequest(
        Long etudiantId,
        @Email String etudiantEmail,
        @NotBlank String sujetPFE,
        String description
) {
}
