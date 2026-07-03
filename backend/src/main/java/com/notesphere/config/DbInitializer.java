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
        // Only seed database if the Super Admin user is not present
        if (!userRepository.existsByEmail("admin@notesphere.com")) {
            System.out.println("--- Seeding Initial NoteSphere Database ---");
            try {
                // Seed Super Admin
                User admin = new User("System Admin", "admin@notesphere.com", passwordEncoder.encode("admin123"), true);
                userRepository.save(admin);

                System.out.println("--- NoteSphere Database Seeding Complete ---");
            } catch (Exception e) {
                System.out.println("Error during database seeding: " + e.getMessage());
                e.printStackTrace();
            }
        } else {
            System.out.println("--- NoteSphere Database already seeded, skipping initialization ---");
        }
    }
}
