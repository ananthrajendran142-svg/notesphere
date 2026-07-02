package com.notesphere.service;

import com.notesphere.dto.NoteDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.VersionHistoryRepository;
import com.notesphere.repository.WorkspaceRepository;
import com.notesphere.repository.WorkspaceMemberRepository;
import com.notesphere.repository.NotificationRepository;
import com.notesphere.service.AuditLogService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class NoteService {

    private final NoteRepository noteRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceService workspaceService;
    private final VersionHistoryRepository versionHistoryRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final WorkspaceMemberRepository memberRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogService auditLogService;
    private final PdfExportService pdfExportService;

    public NoteService(NoteRepository noteRepository,
                       WorkspaceRepository workspaceRepository,
                       WorkspaceService workspaceService,
                       VersionHistoryRepository versionHistoryRepository,
                       SimpMessagingTemplate messagingTemplate,
                       WorkspaceMemberRepository memberRepository,
                       NotificationRepository notificationRepository,
                       AuditLogService auditLogService,
                       PdfExportService pdfExportService) {
        this.noteRepository = noteRepository;
        this.workspaceRepository = workspaceRepository;
        this.workspaceService = workspaceService;
        this.versionHistoryRepository = versionHistoryRepository;
        this.messagingTemplate = messagingTemplate;
        this.memberRepository = memberRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogService = auditLogService;
        this.pdfExportService = pdfExportService;
    }

    @Transactional
    public NoteDto createNote(Long workspaceId, NoteCreateRequest request, User user) {
        if (user.isSuperAdmin()) {
            throw new SecurityException("Super Admins are not allowed to create notes");
        }
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        // Check if user has permission to write (OWNER, ADMIN, MEMBER)
        workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));

        Note note = new Note(request.getTitle(), request.getContent(), workspace, user);
        note = noteRepository.save(note);

        // Save initial snapshot in VersionHistory
        createHistorySnapshot(note, user);

        // Audit Log and Mentions Scan
        auditLogService.log("CREATE_NOTE", "Created note '" + note.getTitle() + "'", workspaceId, user);
        scanForMentions(note, request.getContent(), user);

        return convertToDto(note);
    }

    @Transactional
    public NoteDto updateNote(Long noteId, NoteCreateRequest request, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        // Check if user has permission to write (OWNER, ADMIN, MEMBER)
        workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));

        note.setTitle(request.getTitle());
        note.setContent(request.getContent());
        note.setUpdatedAt(LocalDateTime.now());
        note = noteRepository.save(note);

        // Save snapshot in VersionHistory
        createHistorySnapshot(note, user);

        NoteDto dto = convertToDto(note);

        // Audit Log and Mentions Scan
        auditLogService.log("UPDATE_NOTE", "Updated note '" + note.getTitle() + "'", note.getWorkspace().getId(), user);
        scanForMentions(note, request.getContent(), user);

        // Broadcast note change to all active collaborators on this note
        try {
            messagingTemplate.convertAndSend("/topic/notes/" + noteId, dto);
        } catch (Exception e) {
            System.err.println("Failed to broadcast WebSocket edit: " + e.getMessage());
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public List<NoteDto> getWorkspaceNotes(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        // Check read permission
        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        return noteRepository.findByWorkspace(workspace).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public NoteDto getNote(Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        // Check read permission
        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        return convertToDto(note);
    }

    @Transactional
    public void deleteNote(Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        // Permission rule: Super Admin, Workspace Owner, Workspace Admin, or the Note Creator can delete.
        boolean isCreator = note.getCreatedBy().getId().equals(user.getId());
        if (!user.isSuperAdmin() && !isCreator) {
            workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));
        }

        // Delete associated versions history
        List<VersionHistory> histories = versionHistoryRepository.findByNoteOrderByCreatedAtDesc(note);
        versionHistoryRepository.deleteAll(histories);

        // Audit Log
        auditLogService.log("DELETE_NOTE", "Deleted note '" + note.getTitle() + "'", note.getWorkspace().getId(), user);

        noteRepository.delete(note);
    }

    @Transactional
    public NoteDto restoreVersion(Long noteId, Long versionId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));

        VersionHistory version = versionHistoryRepository.findById(versionId)
                .orElseThrow(() -> new IllegalArgumentException("Version history snapshot not found"));

        if (!version.getNote().getId().equals(noteId)) {
            throw new IllegalArgumentException("Version snapshot does not belong to this note");
        }

        note.setTitle(version.getTitleSnapshot());
        note.setContent(version.getContentSnapshot());
        note.setUpdatedAt(LocalDateTime.now());
        note = noteRepository.save(note);

        // Save snapshot of the recovery event
        createHistorySnapshot(note, user);

        NoteDto dto = convertToDto(note);

        // Broadcast restore event to active users
        try {
            messagingTemplate.convertAndSend("/topic/notes/" + noteId, dto);
        } catch (Exception e) {
            System.err.println("Failed to broadcast WebSocket restore: " + e.getMessage());
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public List<VersionHistoryDto> getNoteHistory(Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        return versionHistoryRepository.findByNoteOrderByCreatedAtDesc(note).stream()
                .map(this::convertToHistoryDto)
                .collect(Collectors.toList());
    }

    private void createHistorySnapshot(Note note, User user) {
        VersionHistory history = new VersionHistory(note, note.getContent(), note.getTitle(), user);
        versionHistoryRepository.save(history);
    }

    public NoteDto convertToDto(Note note) {
        return new NoteDto(
                note.getId(),
                note.getTitle(),
                note.getContent(),
                note.getWorkspace().getId(),
                note.getCreatedBy().getId(),
                note.getCreatedBy().getName(),
                note.getCreatedAt(),
                note.getUpdatedAt()
        );
    }

    private VersionHistoryDto convertToHistoryDto(VersionHistory v) {
        return new VersionHistoryDto(
                v.getId(),
                v.getNote().getId(),
                v.getTitleSnapshot(),
                v.getContentSnapshot(),
                v.getCreatedBy().getId(),
                v.getCreatedBy().getName(),
                v.getCreatedAt()
        );
    }

    private void scanForMentions(Note note, String content, User sender) {
        if (content == null || content.isEmpty()) return;
        List<WorkspaceMember> members = memberRepository.findByWorkspace(note.getWorkspace());
        for (WorkspaceMember member : members) {
            User targetUser = member.getUser();
            if (targetUser.getId().equals(sender.getId())) {
                continue;
            }
            String nameTag = "@" + targetUser.getName().toLowerCase();
            if (content.toLowerCase().contains(nameTag)) {
                String message = sender.getName() + " mentioned you in note: " + note.getTitle();
                boolean exists = notificationRepository.existsByUserAndMessage(targetUser, message);
                if (!exists) {
                    Notification notification = new Notification();
                    notification.setUser(targetUser);
                    notification.setWorkspace(note.getWorkspace());
                    notification.setMessage(message);
                    notification.setType(NotificationType.MENTION);
                    notification.setRead(false);
                    notification = notificationRepository.save(notification);

                    // Send websocket alert
                    try {
                        messagingTemplate.convertAndSendToUser(
                                targetUser.getEmail(),
                                "/queue/notifications",
                                convertToNotificationDto(notification)
                        );
                    } catch (Exception e) {
                        System.err.println("Failed to send WebSocket notification: " + e.getMessage());
                    }
                }
            }
        }
    }

    private com.notesphere.dto.NotificationDto convertToNotificationDto(Notification n) {
        return new com.notesphere.dto.NotificationDto(
                n.getId(),
                n.getUser().getId(),
                n.getMessage(),
                n.getType(),
                n.isRead(),
                n.getWorkspace() != null ? n.getWorkspace().getId() : null,
                n.getWorkspace() != null ? n.getWorkspace().getName() : null,
                n.getCreatedAt()
        );
    }
    @Transactional(readOnly = true)
public byte[] exportNoteAsPdf(Long noteId, User user) {

    Note note = noteRepository.findById(noteId)
            .orElseThrow(() -> new IllegalArgumentException("Note not found"));

    // Permission check
    Workspace workspace = note.getWorkspace();

    if (!user.isSuperAdmin()) {
        workspaceService.checkPermission(
                workspace,
                user,
                java.util.List.of(
                        WorkspaceRole.OWNER,
                        WorkspaceRole.ADMIN,
                        WorkspaceRole.MEMBER,
                        WorkspaceRole.VIEWER
                )
        );
    }

    return pdfExportService.generateNotePdf(note);
}
}
