package com.notesphere.service;

import com.notesphere.dto.WorkspaceTaskDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.UserRepository;
import com.notesphere.repository.WorkspaceRepository;
import com.notesphere.repository.WorkspaceTaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class WorkspaceTaskService {

    private final WorkspaceTaskRepository taskRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;
    private final WorkspaceService workspaceService;
    private final AuditLogService auditLogService;
    private final NoteRepository noteRepository;
    private final EmailService emailService;
    private final NotificationService notificationService;

    public WorkspaceTaskService(WorkspaceTaskRepository taskRepository,
                                WorkspaceRepository workspaceRepository,
                                UserRepository userRepository,
                                WorkspaceService workspaceService,
                                AuditLogService auditLogService,
                                NoteRepository noteRepository,
                                EmailService emailService,
                                NotificationService notificationService) {
        this.taskRepository = taskRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
        this.workspaceService = workspaceService;
        this.auditLogService = auditLogService;
        this.noteRepository = noteRepository;
        this.emailService = emailService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<WorkspaceTaskDto> getWorkspaceTasks(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        return taskRepository.findByWorkspaceOrderByCreatedAtDesc(workspace).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public WorkspaceTaskDto createTask(Long workspaceId, WorkspaceTaskCreateRequest request, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));

        User assignedUser = null;
        if (request.getAssignedUserId() != null) {
            assignedUser = userRepository.findById(request.getAssignedUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Assigned user not found"));
            // Prevent admin or super admin from assigning a task to themselves
            if (user.isSuperAdmin() || user.getRoles().contains(com.notesphere.model.WorkspaceRole.ADMIN)) {
                if (assignedUser.getId().equals(user.getId())) {
                    throw new SecurityException("Admins cannot assign tasks to themselves. Assign to another user.");
                }
            }
        }

        TaskStatus status = TaskStatus.TODO;
        if (request.getStatus() != null) {
            try {
                status = TaskStatus.valueOf(request.getStatus().toUpperCase());
            } catch (Exception e) {
                // Default to TODO
            }
        }

        WorkspaceTask task = new WorkspaceTask(
                request.getTitle(),
                request.getDescription(),
                status,
                workspace,
                assignedUser,
                user
        );

        task = taskRepository.save(task);

        // Audit Log
        auditLogService.log("CREATE_TASK", "Created task: " + task.getTitle(), workspaceId, user);

        if (assignedUser != null) {
            emailService.sendTaskAssignmentEmail(assignedUser.getEmail(), assignedUser.getName(), task.getTitle(), workspace.getName());
            notificationService.createNotification(
                    assignedUser,
                    "You have been assigned the task '" + task.getTitle() + "' in workspace '" + workspace.getName() + "'",
                    com.notesphere.model.NotificationType.MENTION,
                    workspace
            );
        }

        return convertToDto(task);
    }

    @Transactional
    public WorkspaceTaskDto updateTaskStatus(Long taskId, String statusStr, Long assignedUserId, User user) {
        WorkspaceTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));

        // 1. Task locking: completed tasks cannot be updated
        if (task.getStatus() == TaskStatus.DONE) {
            throw new SecurityException("Completed tasks are locked and cannot be modified");
        }

        // 2. Assignee rights check: if assigned, only the assignee has rights
        if (task.getAssignedUser() != null && !task.getAssignedUser().getId().equals(user.getId())) {
            throw new SecurityException("Once a task is assigned, only the assignee has rights to it");
        }

        // 3. Fallback standard membership permission check if not assigned
        if (task.getAssignedUser() == null) {
            workspaceService.checkPermission(task.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));
        }

        if (statusStr != null && !statusStr.trim().isEmpty() && !"null".equalsIgnoreCase(statusStr)) {
            try {
                TaskStatus newStatus = TaskStatus.valueOf(statusStr.toUpperCase());
                task.setStatus(newStatus);
            } catch (Exception e) {
                throw new IllegalArgumentException("Invalid task status: " + statusStr);
            }
        }

        if (assignedUserId != null) {
            // Only OWNER and ADMIN can assign tasks (when unassigned, since once assigned, only the assignee can update it)
            workspaceService.checkPermission(task.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));

            Long oldAssigneeId = task.getAssignedUser() != null ? task.getAssignedUser().getId() : null;
            if (assignedUserId == -1) {
                task.setAssignedUser(null);
            } else {
                if (oldAssigneeId == null || !oldAssigneeId.equals(assignedUserId)) {
                    User assignee = userRepository.findById(assignedUserId)
        .orElseThrow(() -> new IllegalArgumentException("Assignee user not found"));
    // Prevent admin or super admin from assigning a task to themselves
    if (user.isSuperAdmin() || user.getRoles().contains(com.notesphere.model.WorkspaceRole.ADMIN)) {
        if (assignee.getId().equals(user.getId())) {
            throw new SecurityException("Admins cannot assign tasks to themselves. Assign to another user.");
        }
    }
    task.setAssignedUser(assignee);
                    
                    // Send task assignment email and notification
                    emailService.sendTaskAssignmentEmail(assignee.getEmail(), assignee.getName(), task.getTitle(), task.getWorkspace().getName());
                    notificationService.createNotification(
                            assignee,
                            "You have been assigned the task '" + task.getTitle() + "' in workspace '" + task.getWorkspace().getName() + "'",
                            com.notesphere.model.NotificationType.MENTION,
                            task.getWorkspace()
                    );
                }
            }
        }

        task = taskRepository.save(task);

        // Audit Log
        auditLogService.log("UPDATE_TASK", "Updated task '" + task.getTitle() + "' status to " + task.getStatus(), task.getWorkspace().getId(), user);

        return convertToDto(task);
    }

    @Transactional
    public void deleteTask(Long taskId, User user) {
        WorkspaceTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));

        if (task.getAssignedUser() != null) {
            if (!task.getAssignedUser().getId().equals(user.getId())) {
                throw new SecurityException("Once a task is assigned, only the assignee has rights to it");
            }
        } else {
            workspaceService.checkPermission(task.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));
        }

        // Audit Log
        auditLogService.log("DELETE_TASK", "Deleted task: " + task.getTitle(), task.getWorkspace().getId(), user);

        taskRepository.delete(task);
    }

    @Transactional
    public List<WorkspaceTaskDto> scanWorkspaceNotesForTasks(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));

        List<Note> notes = noteRepository.findByWorkspace(workspace);
        List<WorkspaceTask> existingTasks = taskRepository.findByWorkspaceOrderByCreatedAtDesc(workspace);
        List<String> existingTitles = existingTasks.stream()
                .map(t -> t.getTitle().toLowerCase().trim())
                .collect(Collectors.toList());

        // Regex patterns to capture tasks:
        // Pattern 1: HTML Checklist lists (<li data-checked="false">Task Description</li>)
        Pattern htmlPattern = Pattern.compile("<li[^>]*data-checked=\"false\"[^>]*>(.*?)</li>", Pattern.CASE_INSENSITIVE);
        // Pattern 2: Text checkbox checklists (- [ ] Task Description)
        Pattern mdPattern = Pattern.compile("- \\[ \\]\\s+([^\\n<]+)");

        int extractedCount = 0;

        for (Note note : notes) {
            String content = note.getContent();
            if (content == null || content.isEmpty()) {
                continue;
            }

            List<String> items = new ArrayList<>();

            // Scan HTML checkboxes
            Matcher htmlMatcher = htmlPattern.matcher(content);
            while (htmlMatcher.find()) {
                String taskText = htmlMatcher.group(1).replaceAll("<[^>]*>", "").trim();
                if (!taskText.isEmpty()) {
                    items.add(taskText);
                }
            }

            // Scan MD checkboxes
            Matcher mdMatcher = mdPattern.matcher(content);
            while (mdMatcher.find()) {
                String taskText = mdMatcher.group(1).trim();
                if (!taskText.isEmpty()) {
                    items.add(taskText);
                }
            }

            for (String title : items) {
                String cleanTitle = title.length() > 80 ? title.substring(0, 77) + "..." : title;
                if (!existingTitles.contains(cleanTitle.toLowerCase().trim())) {
                    WorkspaceTask newTask = new WorkspaceTask(
                            cleanTitle,
                            "Auto-extracted from note: " + note.getTitle(),
                            TaskStatus.TODO,
                            workspace,
                            null, // unassigned by default
                            user
                    );
                    taskRepository.save(newTask);
                    existingTitles.add(cleanTitle.toLowerCase().trim());
                    extractedCount++;
                }
            }
        }

        // Audit Log
        if (extractedCount > 0) {
            auditLogService.log("SCAN_TASKS", "AI Task Scanner extracted " + extractedCount + " new tasks from workspace notes", workspaceId, user);
        }

        return taskRepository.findByWorkspaceOrderByCreatedAtDesc(workspace).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private WorkspaceTaskDto convertToDto(WorkspaceTask task) {
        return new WorkspaceTaskDto(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus().name(),
                task.getAssignedUser() != null ? task.getAssignedUser().getId() : null,
                task.getAssignedUser() != null ? task.getAssignedUser().getName() : null,
                task.getCreatedBy().getId(),
                task.getCreatedBy().getName(),
                task.getCreatedAt()
        );
    }
}
