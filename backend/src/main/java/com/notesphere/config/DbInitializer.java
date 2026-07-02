package com.notesphere.config;

import com.notesphere.model.*;
import com.notesphere.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DbInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository memberRepository;
    private final NoteRepository noteRepository;
    private final CommentRepository commentRepository;
    private final AttachmentRepository attachmentRepository;
    private final AuditLogRepository auditLogRepository;
    private final NotificationRepository notificationRepository;
    private final VersionHistoryRepository versionHistoryRepository;
    private final WorkspaceTaskRepository workspaceTaskRepository;
    private final PasswordEncoder passwordEncoder;

    public DbInitializer(UserRepository userRepository,
                         WorkspaceRepository workspaceRepository,
                         WorkspaceMemberRepository memberRepository,
                         NoteRepository noteRepository,
                         CommentRepository commentRepository,
                         AttachmentRepository attachmentRepository,
                         AuditLogRepository auditLogRepository,
                         NotificationRepository notificationRepository,
                         VersionHistoryRepository versionHistoryRepository,
                         WorkspaceTaskRepository workspaceTaskRepository,
                         PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.memberRepository = memberRepository;
        this.noteRepository = noteRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.auditLogRepository = auditLogRepository;
        this.notificationRepository = notificationRepository;
        this.versionHistoryRepository = versionHistoryRepository;
        this.workspaceTaskRepository = workspaceTaskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        // Always reset on startup to clean up all other users and keep only Super Admin

        System.out.println("--- Resetting NoteSphere Database: Cleaning up all tables safely ---");
        try {
            commentRepository.deleteAll();
            attachmentRepository.deleteAll();
            versionHistoryRepository.deleteAll();
            workspaceTaskRepository.deleteAll();
            memberRepository.deleteAll();
            noteRepository.deleteAll();
            auditLogRepository.deleteAll();
            notificationRepository.deleteAll();
            workspaceRepository.deleteAll();
            userRepository.deleteAll();
        } catch (Exception e) {
            System.out.println("Error during database reset: " + e.getMessage());
            e.printStackTrace();
        }

        // Seed Super Admin
        User admin = new User("System Admin", "admin@notesphere.com", passwordEncoder.encode("admin123"), true);
        userRepository.save(admin);
        System.out.println("--- NoteSphere Database Reset Complete: Super Admin ONLY ---");
    }
}
