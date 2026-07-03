package com.siga.internshipflow.repository;

import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Candidature.StatutCandidature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidatureRepository extends JpaRepository<Candidature, Long> {
    List<Candidature> findByStatut(StatutCandidature statut);
    List<Candidature> findByEtudiantIdOrderByDateDepotDesc(Long etudiantId);
}
