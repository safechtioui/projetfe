package com.siga.internshipflow.dto;

import java.util.List;

public record AiScoringResponse(
        Double score,
        Double confidence,
        String recommendation,
        List<String> reasons,
        String source,
        String modelVersion
) {
}
