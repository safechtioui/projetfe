package com.siga.internshipflow.repository;

import com.siga.internshipflow.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop20ByDestinataireInOrderByDateEnvoiDesc(Collection<String> destinataires);
}
