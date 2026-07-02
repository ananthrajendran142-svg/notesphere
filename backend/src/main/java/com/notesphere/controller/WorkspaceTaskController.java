package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.WorkspaceTaskDtos.*;
import com.notesphere.service.WorkspaceTaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceTaskController {

    private final WorkspaceTaskService taskService;

    public WorkspaceTaskController(WorkspaceTaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping("/{workspaceId}/tasks")
    public ResponseEntity<List<WorkspaceTaskDto>> getTasks(@PathVariable Long workspaceId,
                                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<WorkspaceTaskDto> list = taskService.getWorkspaceTasks(workspaceId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/{workspaceId}/tasks")
    public ResponseEntity<WorkspaceTaskDto> createTask(@PathVariable Long workspaceId,
                                                       @RequestBody WorkspaceTaskCreateRequest request,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceTaskDto dto = taskService.createTask(workspaceId, request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @PutMapping("/tasks/{taskId}")
    public ResponseEntity<WorkspaceTaskDto> updateTask(@PathVariable Long taskId,
                                                       @RequestParam(required = false) String status,
                                                       @RequestParam(required = false) Long assignedUserId,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceTaskDto dto = taskService.updateTaskStatus(taskId, status, assignedUserId, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/tasks/{taskId}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        taskService.deleteTask(taskId, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{workspaceId}/tasks/scan")
    public ResponseEntity<List<WorkspaceTaskDto>> scanTasks(@PathVariable Long workspaceId,
                                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<WorkspaceTaskDto> list = taskService.scanWorkspaceNotesForTasks(workspaceId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }
}
