package com.siga.internshipflow.controller;

import com.siga.internshipflow.dto.StageUpdateRequest;
import com.siga.internshipflow.model.Stage;
import com.siga.internshipflow.service.StageService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stages")
@Validated
public class StageController {

    private final StageService stageService;

    public StageController(StageService stageService) {
        this.stageService = stageService;
    }

    @PostMapping("/candidature/{candidatureId}")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Stage> createFromCandidature(@PathVariable Long candidatureId,
                                                       @RequestBody @Validated StageUpdateRequest request) {
        Stage created = stageService.createFromCandidature(candidatureId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public Stage updateStage(@PathVariable Long id, @RequestBody @Validated StageUpdateRequest request) {
        return stageService.updateStage(id, request);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERVISEUR','RH','ADMIN')")
    public List<Stage> list() {
        return stageService.findAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERVISEUR','RH','ADMIN')")
    public Stage get(@PathVariable Long id) {
        return stageService.findById(id);
    }
}
