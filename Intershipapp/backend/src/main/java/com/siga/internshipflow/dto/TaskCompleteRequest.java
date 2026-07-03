package com.siga.internshipflow.dto;

import jakarta.validation.constraints.NotBlank;

public record TaskCompleteRequest(
        @NotBlank String decision
) {}
