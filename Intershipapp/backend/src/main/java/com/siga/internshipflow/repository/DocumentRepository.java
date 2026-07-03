package com.siga.internshipflow.repository;

import com.siga.internshipflow.model.Document;
import com.siga.internshipflow.model.Document.TypeDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByType(TypeDocument type);
    List<Document> findByCandidatureIdOrderByDateUploadDesc(Long candidatureId);
}
