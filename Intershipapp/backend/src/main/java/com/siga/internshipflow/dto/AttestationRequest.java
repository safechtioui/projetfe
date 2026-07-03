package com.siga.internshipflow.dto;

import com.siga.internshipflow.model.Attestation.TypeAttestation;
import jakarta.validation.constraints.NotNull;

public record AttestationRequest(
        @NotNull Long stageId,
        @NotNull TypeAttestation type
) {
}

