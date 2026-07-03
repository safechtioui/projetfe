package com.siga.internshipflow.controller;

import com.siga.internshipflow.dto.TaskCompleteRequest;
import com.siga.internshipflow.dto.TaskSummary;
import com.siga.internshipflow.dto.StageUpdateRequest;
import com.siga.internshipflow.model.Candidature;
import com.siga.internshipflow.service.CandidatureService;
import com.siga.internshipflow.service.WorkflowService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/workflows")
@Validated
public class WorkflowController {
    private final WorkflowService workflowService;
    private final CandidatureService candidatureService;

    public WorkflowController(WorkflowService workflowService, CandidatureService candidatureService) {
        this.workflowService = workflowService;
        this.candidatureService = candidatureService;
    }

    @PostMapping("/candidatures/{id}/start")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Map<String, String>> startCandidature(@PathVariable Long id) {
        Candidature candidature = candidatureService.findById(id);
        String processInstanceId = workflowService.startCandidatureProcess(candidature);
        return ResponseEntity.ok(Map.of("processInstanceId", processInstanceId == null ? "" : processInstanceId));
    }

    @GetMapping("/tasks")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<TaskSummary> listTasks(@RequestParam Long candidatureId) {
        return workflowService.listTasksByCandidature(candidatureId).stream()
                .map(this::toSummary)
                .toList();
    }

    @GetMapping("/tasks/all")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public List<TaskSummary> listAllTasks() {
        return workflowService.listAllTasks().stream()
                .map(this::toSummary)
                .toList();
    }

    @PostMapping("/tasks/{taskId}/complete")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Void> completeTask(@PathVariable String taskId,
                                             @RequestBody @Validated TaskCompleteRequest request) {
        workflowService.completeTask(taskId, request.decision());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/tasks/{taskId}/complete-stage")
    @PreAuthorize("hasAnyRole('RH','ADMIN')")
    public ResponseEntity<Void> completeStageTask(@PathVariable String taskId,
                                                  @RequestBody @Validated StageUpdateRequest request) {
        workflowService.completeStageTask(taskId, request);
        return ResponseEntity.noContent().build();
    }

    private TaskSummary toSummary(org.camunda.bpm.engine.task.Task task) {
        Long candidatureId = workflowService.resolveCandidatureId(task.getId());
        return new TaskSummary(
                task.getId(),
                task.getName(),
                task.getTaskDefinitionKey(),
                task.getAssignee(),
                task.getCreateTime(),
                candidatureId
        );
    }
}
