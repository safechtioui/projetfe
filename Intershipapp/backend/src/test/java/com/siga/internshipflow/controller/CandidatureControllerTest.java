package com.siga.internshipflow.controller;

import java.util.Collections;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.siga.internshipflow.dto.CandidatureRequest;
import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Candidature.StatutCandidature;
import com.siga.internshipflow.service.CandidatureService;

class CandidatureControllerTest {

    private final CandidatureService candidatureService = mock(CandidatureService.class);
    private final CandidatureController candidatureController = new CandidatureController(candidatureService);

    @Test
    @DisplayName("GET /candidatures retourne une liste vide")
    void listEmpty() {
        when(candidatureService.findAll()).thenReturn(Collections.emptyList());

        var response = candidatureController.list(null);

        if (response == null || !response.isEmpty()) {
            throw new AssertionError("Expected an empty candidature list");
        }
    }

    @Test
    @DisplayName("POST /candidatures cree une candidature")
    void create() {
        CandidatureRequest request = new CandidatureRequest(1L, null, "Sujet", "Desc");
        Candidature saved = new Candidature();
        saved.setId(1L);
        saved.setSujetPFE("Sujet");
        saved.setDescription("Desc");
        saved.setStatut(StatutCandidature.DEPOSEE);

        when(candidatureService.create(any())).thenReturn(saved);

        var response = candidatureController.create(null, request);

        if (response == null) {
            throw new AssertionError("Expected a response from create");
        }
        if (response.getStatusCode().value() != 201) {
            throw new AssertionError("Expected HTTP 201 status");
        }
        if (!saved.equals(response.getBody())) {
            throw new AssertionError("Expected the saved candidature to be returned");
        }
    }
}
