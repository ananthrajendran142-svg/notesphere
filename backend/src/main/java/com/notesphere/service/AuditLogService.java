package com.notesphere.service;

import com.notesphere.model.AuditLog;
import com.notesphere.model.User;
import com.notesphere.model.Workspace;
import com.notesphere.model.WorkspaceMember;
import com.notesphere.model.WorkspaceRole;
import com.notesphere.repository.AuditLogRepository;
import com.notesphere.repository.WorkspaceMemberRepository;
import com.notesphere.repository.WorkspaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository memberRepository;

    public AuditLogService(AuditLogRepository auditLogRepository,
                           WorkspaceRepository workspaceRepository,
                           WorkspaceMemberRepository memberRepository) {
        this.auditLogRepository = auditLogRepository;
        this.workspaceRepository = workspaceRepository;
        this.memberRepository = memberRepository;
    }

    @Transactional
    public void log(String action, String details, Long workspaceId, User user) {
        AuditLog logEntry = new AuditLog(
                action,
                details,
                workspaceId,
                user != null ? user.getId() : 0L,
                user != null ? user.getName() : "System"
        );
        auditLogRepository.save(logEntry);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getPlatformLogs(User user) {
        if (!user.isSuperAdmin()) {
            throw new SecurityException("Only Super Admins can access platform-wide audit logs");
        }
        return auditLogRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getWorkspaceLogs(Long workspaceId, User user) {
        if (!user.isSuperAdmin()) {
            Workspace workspace = workspaceRepository.findById(workspaceId)
                    .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));
            
            if (!workspace.getOwner().getId().equals(user.getId())) {
                WorkspaceRole role = memberRepository.findByWorkspaceAndUser(workspace, user)
                        .map(WorkspaceMember::getRole)
                        .orElseThrow(() -> new SecurityException("You are not a member of this workspace"));
                
                if (role != WorkspaceRole.OWNER && role != WorkspaceRole.ADMIN) {
                    throw new SecurityException("Only workspace Admins can access workspace audit logs");
                }
            }
        }
        return auditLogRepository.findByWorkspaceIdOrderByCreatedAtDesc(workspaceId);
    }
}
