package com.siga.internshipflow.dto;

import java.util.Date;

public record TaskSummary(
        String id,
        String name,
        String definitionKey,
        String assignee,
        Date created,
        Long candidatureId
) {}
