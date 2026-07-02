package com.notesphere.service;

import com.notesphere.dto.CommentDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.CommentRepository;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final NoteRepository noteRepository;
    private final UserRepository userRepository;
    private final WorkspaceService workspaceService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public CommentService(CommentRepository commentRepository,
                          NoteRepository noteRepository,
                          UserRepository userRepository,
                          WorkspaceService workspaceService,
                          NotificationService notificationService,
                          AuditLogService auditLogService) {
        this.commentRepository = commentRepository;
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
        this.workspaceService = workspaceService;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public CommentDto addComment(Long noteId, CommentCreateRequest request, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        // Verify workspace access
        workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));

        Comment parent = null;
        if (request.getParentId() != null) {
            parent = commentRepository.findById(request.getParentId())
                    .orElseThrow(() -> new IllegalArgumentException("Parent comment not found"));
        }

        Comment comment = new Comment(note, user, request.getContent(), parent);
        comment = commentRepository.save(comment);

        // 1. Notify parent comment author (if this is a reply and the author is a different user)
        if (parent != null && !parent.getUser().getId().equals(user.getId())) {
            notificationService.createNotification(
                    parent.getUser(),
                    user.getName() + " replied to your comment on note '" + note.getTitle() + "'",
                    NotificationType.COMMENT,
                    note.getWorkspace()
            );
        } else {
            // Otherwise notify the note creator
            if (!note.getCreatedBy().getId().equals(user.getId())) {
                notificationService.createNotification(
                        note.getCreatedBy(),
                        user.getName() + " commented on your note '" + note.getTitle() + "'",
                        NotificationType.COMMENT,
                        note.getWorkspace()
                );
            }
        }

        // 2. Parse @mentions and notify mentioned users
        parseAndNotifyMentions(request.getContent(), user, note);

        // Audit Log
        auditLogService.log("ADD_COMMENT", "Added comment to note '" + note.getTitle() + "'", note.getWorkspace().getId(), user);

        return convertToDto(comment);
    }

    @Transactional(readOnly = true)
    public List<CommentDto> getNoteCommentsThreaded(Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        List<Comment> allComments = commentRepository.findByNoteOrderByCreatedAtAsc(note);
        
        // Build comments tree
        Map<Long, CommentDto> dtoMap = new HashMap<>();
        List<CommentDto> rootDtos = new ArrayList<>();

        // Convert all comments to DTO and put in a map
        for (Comment c : allComments) {
            CommentDto dto = convertToDto(c);
            dtoMap.put(dto.getId(), dto);
            if (c.getParent() == null) {
                rootDtos.add(dto);
            }
        }

        // Connect replies
        for (Comment c : allComments) {
            if (c.getParent() != null) {
                CommentDto parentDto = dtoMap.get(c.getParent().getId());
                CommentDto replyDto = dtoMap.get(c.getId());
                if (parentDto != null && replyDto != null) {
                    parentDto.getReplies().add(replyDto);
                }
            }
        }

        return rootDtos;
    }

    @Transactional
    public void deleteComment(Long commentId, User user) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("Comment not found"));

        // Rules: Super Admin, Workspace Owner/Admin, or comment author can delete.
        boolean isAuthor = comment.getUser().getId().equals(user.getId());
        if (!user.isSuperAdmin() && !isAuthor) {
            workspaceService.checkPermission(comment.getNote().getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));
        }

        // Audit Log
        auditLogService.log("DELETE_COMMENT", "Deleted comment from note '" + comment.getNote().getTitle() + "'", comment.getNote().getWorkspace().getId(), user);

        commentRepository.delete(comment);
    }

    private void parseAndNotifyMentions(String content, User sender, Note note) {
        // Regex pattern to find @username or @email
        Pattern pattern = Pattern.compile("@([^\\s@]+)");
        Matcher matcher = pattern.matcher(content);

        while (matcher.find()) {
            String handle = matcher.group(1);
            // Search user by email or name
            Optional<User> mentionedUserOpt = userRepository.findByEmail(handle);
            if (mentionedUserOpt.isEmpty()) {
                // If not email, search by name
                mentionedUserOpt = userRepository.findAll().stream()
                        .filter(u -> u.getName().equalsIgnoreCase(handle.replace("_", " ")))
                        .findFirst();
            }

            if (mentionedUserOpt.isPresent()) {
                User targetUser = mentionedUserOpt.get();
                // Send notification only if they are not the sender
                if (!targetUser.getId().equals(sender.getId())) {
                    notificationService.createNotification(
                            targetUser,
                            sender.getName() + " mentioned you in a comment on note '" + note.getTitle() + "'",
                            NotificationType.MENTION,
                            note.getWorkspace()
                    );
                }
            }
        }
    }

    public CommentDto convertToDto(Comment c) {
        return new CommentDto(
                c.getId(),
                c.getNote().getId(),
                c.getUser().getId(),
                c.getUser().getName(),
                c.getUser().getEmail(),
                c.getContent(),
                c.getParent() != null ? c.getParent().getId() : null,
                c.getCreatedAt()
        );
    }
}
