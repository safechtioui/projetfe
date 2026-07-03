package com.siga.internshipflow.repository;

import com.siga.internshipflow.model.Attestation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AttestationRepository extends JpaRepository<Attestation, Long> {
    Optional<Attestation> findByStage_IdAndType(Long stageId, Attestation.TypeAttestation type);
}
