package com.siga.internshipflow.service;

import com.siga.internshipflow.model.Notification;
import com.siga.internshipflow.model.Notification.TypeNotification;
import com.siga.internshipflow.repository.NotificationRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepository,
                               SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyRh(String message, TypeNotification type, Long candidatureId) {
        notifyRoles(List.of("RH"), message, type, candidatureId);
    }

    public void notifyRoles(Collection<String> roles, String message, TypeNotification type, Long candidatureId) {
        if (roles == null || roles.isEmpty()) {
            return;
        }
        roles.stream()
                .filter(role -> role != null && !role.isBlank())
                .forEach(role -> createAndDispatch(role, message, type, candidatureId));
    }

    public void notifyUser(String userIdentifier, String message, TypeNotification type, Long candidatureId) {
        if (userIdentifier == null || userIdentifier.isBlank()) {
            return;
        }
        createAndDispatch(userIdentifier, message, type, candidatureId);
    }

    public List<Notification> findRecentForDestinataires(Collection<String> destinataires) {
        if (destinataires == null || destinataires.isEmpty()) {
            return List.of();
        }
        return notificationRepository.findTop20ByDestinataireInOrderByDateEnvoiDesc(destinataires);
    }

    private void createAndDispatch(String destinataire, String message, TypeNotification type, Long candidatureId) {
        Notification notification = new Notification();
        notification.setDestinataire(destinataire);
        notification.setMessage(message);
        notification.setType(type);
        notification.setCandidatureId(candidatureId);
        notificationRepository.save(notification);

        Map<String, Object> payload = new HashMap<>();
        payload.put("id", notification.getId());
        payload.put("destinataire", destinataire);
        payload.put("message", message);
        payload.put("type", type.name());
        payload.put("candidatureId", candidatureId);
        payload.put("date", notification.getDateEnvoi());

        messagingTemplate.convertAndSend("/topic/notifications/" + toTopicKey(destinataire), payload, Map.of());
    }

    private String toTopicKey(String value) {
        return value.replaceAll("[^a-zA-Z0-9_-]", "_");
    }
}
