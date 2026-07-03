package com.siga.internshipflow.service;

import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.model.Candidature.StatutCandidature;
import com.siga.internshipflow.dto.StageUpdateRequest;
import com.siga.internshipflow.repository.CandidatureRepository;
import org.camunda.bpm.engine.RuntimeService;
import org.camunda.bpm.engine.TaskService;
import org.camunda.bpm.engine.task.Task;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class WorkflowService {
    private static final String PROCESS_KEY = "candidature-process";
    private static final String TASK_REVIEW = "UserTask_Review";
    private static final String TASK_CREATE_STAGE = "UserTask_CreateStage";

    private final ObjectProvider<RuntimeService> runtimeServiceProvider;
    private final ObjectProvider<TaskService> taskServiceProvider;
    private final CandidatureRepository candidatureRepository;
    private final NotificationService notificationService;
    private final StageService stageService;

    @Value("${camunda.bpm.enabled:false}")
    private boolean camundaEnabled;

    public WorkflowService(ObjectProvider<RuntimeService> runtimeServiceProvider,
                           ObjectProvider<TaskService> taskServiceProvider,
                           CandidatureRepository candidatureRepository,
                           NotificationService notificationService,
                           StageService stageService) {
        this.runtimeServiceProvider = runtimeServiceProvider;
        this.taskServiceProvider = taskServiceProvider;
        this.candidatureRepository = candidatureRepository;
        this.notificationService = notificationService;
        this.stageService = stageService;
    }

    public String startCandidatureProcess(Candidature candidature) {
        if (!camundaEnabled || candidature == null) {
            return null;
        }
        RuntimeService runtimeService = runtimeServiceProvider.getIfAvailable();
        if (runtimeService == null) {
            return null;
        }
        Map<String, Object> vars = new HashMap<>();
        vars.put("candidatureId", candidature.getId());
        vars.put("decision", "");
        String processInstanceId = runtimeService.startProcessInstanceByKey(PROCESS_KEY, vars).getProcessInstanceId();
        candidature.setProcessInstanceId(processInstanceId);
        candidature.setStatut(StatutCandidature.EN_ATTENTE);
        candidatureRepository.save(candidature);
        notificationService.notifyRoles(
                List.of("RH", "ADMIN"),
                "Nouvelle candidature en attente",
                com.siga.internshipflow.model.Notification.TypeNotification.NOUVELLE_CANDIDATURE,
                candidature.getId()
        );
        return processInstanceId;
    }

    @Transactional(readOnly = true)
    public List<Task> listTasksByCandidature(Long candidatureId) {
        TaskService taskService = taskServiceProvider.getIfAvailable();
        if (!camundaEnabled || taskService == null || candidatureId == null) {
            return List.of();
        }
        return taskService.createTaskQuery()
                .processVariableValueEquals("candidatureId", candidatureId)
                .list();
    }

    @Transactional(readOnly = true)
    public List<Task> listAllTasks() {
        TaskService taskService = taskServiceProvider.getIfAvailable();
        if (!camundaEnabled || taskService == null) {
            return List.of();
        }
        return taskService.createTaskQuery()
                .orderByTaskCreateTime()
                .desc()
                .list();
    }

    @Transactional(readOnly = true)
    public Long resolveCandidatureId(String taskId) {
        if (!camundaEnabled || taskId == null || taskId.isBlank()) {
            return null;
        }
        TaskService taskService = taskServiceProvider.getIfAvailable();
        if (taskService == null) {
            return null;
        }

        Object rawValue = taskService.getVariable(taskId, "candidatureId");
        if (rawValue instanceof Long value) {
            return value;
        }
        if (rawValue instanceof Integer value) {
            return value.longValue();
        }
        if (rawValue instanceof String value) {
            try {
                return Long.parseLong(value);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    public void completeTask(String taskId, String decision) {
        if (!camundaEnabled) {
            throw new IllegalStateException("Camunda est desactive");
        }
        TaskService taskService = taskServiceProvider.getIfAvailable();
        if (taskService == null) {
            throw new IllegalStateException("TaskService Camunda indisponible");
        }
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();
        if (task == null) {
            throw new IllegalArgumentException("Tache Camunda introuvable");
        }
        if (!TASK_REVIEW.equals(task.getTaskDefinitionKey())) {
            throw new IllegalArgumentException("La decision n'est pas applicable a cette tache");
        }
        Object candidatureIdObj = taskService.getVariable(taskId, "candidatureId");
        Map<String, Object> vars = new HashMap<>();
        vars.put("decision", decision);
        taskService.complete(taskId, vars);

        if (candidatureIdObj instanceof Long candidatureId) {
            updateCandidatureStatus(candidatureId, decision);
        } else if (candidatureIdObj instanceof Integer candidatureId) {
            updateCandidatureStatus(candidatureId.longValue(), decision);
        }
    }

    public void completeStageTask(String taskId, StageUpdateRequest request) {
        if (!camundaEnabled) {
            throw new IllegalStateException("Camunda est desactive");
        }
        TaskService taskService = taskServiceProvider.getIfAvailable();
        if (taskService == null) {
            throw new IllegalStateException("TaskService Camunda indisponible");
        }
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();
        if (task == null) {
            throw new IllegalArgumentException("Tache Camunda introuvable");
        }
        if (!TASK_CREATE_STAGE.equals(task.getTaskDefinitionKey())) {
            throw new IllegalArgumentException("La creation de stage n'est pas applicable a cette tache");
        }
        Object candidatureIdObj = taskService.getVariable(taskId, "candidatureId");

        if (candidatureIdObj instanceof Long candidatureId) {
            stageService.createOrUpdateFromCandidature(candidatureId, request);
            taskService.complete(taskId);
            markStageCreated(candidatureId);
        } else if (candidatureIdObj instanceof Integer candidatureId) {
            stageService.createOrUpdateFromCandidature(candidatureId.longValue(), request);
            taskService.complete(taskId);
            markStageCreated(candidatureId.longValue());
        } else {
            throw new IllegalArgumentException("Candidature liee a la tache introuvable");
        }
    }

    private void updateCandidatureStatus(Long candidatureId, String decision) {
        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new IllegalArgumentException("Candidature introuvable"));
        if ("ACCEPTEE".equalsIgnoreCase(decision)) {
            candidature.setStatut(StatutCandidature.ACCEPTEE);
            notificationService.notifyRoles(
                    List.of("RH", "ADMIN"),
                    "Candidature acceptee",
                    com.siga.internshipflow.model.Notification.TypeNotification.CANDIDATURE_ACCEPTEE,
                    candidatureId
            );
            notificationService.notifyUser(
                    candidature.getEtudiant().getEmail(),
                    "Votre candidature a ete acceptee",
                    com.siga.internshipflow.model.Notification.TypeNotification.CANDIDATURE_ACCEPTEE,
                    candidatureId
            );
        } else if ("REJETEE".equalsIgnoreCase(decision)) {
            candidature.setStatut(StatutCandidature.REJETEE);
            notificationService.notifyRoles(
                    List.of("RH", "ADMIN"),
                    "Candidature rejetee",
                    com.siga.internshipflow.model.Notification.TypeNotification.CANDIDATURE_REJETEE,
                    candidatureId
            );
            notificationService.notifyUser(
                    candidature.getEtudiant().getEmail(),
                    "Votre candidature a ete rejetee",
                    com.siga.internshipflow.model.Notification.TypeNotification.CANDIDATURE_REJETEE,
                    candidatureId
            );
        }
        candidatureRepository.save(candidature);
    }

    private void markStageCreated(Long candidatureId) {
        Candidature candidature = candidatureRepository.findById(candidatureId)
                .orElseThrow(() -> new IllegalArgumentException("Candidature introuvable"));
        candidature.setStatut(StatutCandidature.EN_STAGE);
        candidatureRepository.save(candidature);
        notificationService.notifyRoles(
                List.of("RH", "ADMIN"),
                "Stage cree pour la candidature",
                com.siga.internshipflow.model.Notification.TypeNotification.STAGE_DEMARRE,
                candidatureId
        );
        notificationService.notifyUser(
                candidature.getEtudiant().getEmail(),
                "Un stage a ete cree pour votre candidature",
                com.siga.internshipflow.model.Notification.TypeNotification.STAGE_DEMARRE,
                candidatureId
        );
    }
}
