package com.siga.internshipflow.controller;

import com.siga.internshipflow.dto.AttestationRequest;
import com.siga.internshipflow.model.Attestation;
import com.siga.internshipflow.service.AttestationService;
import org.springframework.core.io.Resource;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/attestations")
@Validated
public class AttestationController {

    private final AttestationService attestationService;

    public AttestationController(AttestationService attestationService) {
        this.attestationService = attestationService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Attestation> generate(@RequestBody @Validated AttestationRequest request) {
        Attestation generated = attestationService.generate(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(generated);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<Attestation> list() {
        return attestationService.findAll();
    }

    @GetMapping("/{id}/pdf")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Resource> downloadPdf(@PathVariable Long id) {
        Resource resource = attestationService.loadPdf(id);
        MediaType mediaType = MediaType.APPLICATION_PDF;
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + attestationService.filename(id) + "\"")
                .body(resource);
    }
}
