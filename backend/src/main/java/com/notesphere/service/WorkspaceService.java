package com.notesphere.service;

import com.notesphere.dto.WorkspaceDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.UserRepository;
import com.notesphere.repository.WorkspaceMemberRepository;
import com.notesphere.repository.WorkspaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final AuditLogService auditLogService;

    public WorkspaceService(WorkspaceRepository workspaceRepository,
                            WorkspaceMemberRepository memberRepository,
                            UserRepository userRepository,
                            NotificationService notificationService,
                            EmailService emailService,
                            AuditLogService auditLogService) {
        this.workspaceRepository = workspaceRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public WorkspaceDto createWorkspace(WorkspaceCreateRequest request, User user) {
        if (user.isSuperAdmin()) {
            throw new SecurityException("Super Admins are not allowed to create workspaces");
        }
        Workspace workspace = new Workspace(request.getName(), request.getDescription(), user);
        workspace = workspaceRepository.save(workspace);

        // Creator automatically becomes ADMIN
        WorkspaceMember member = new WorkspaceMember(workspace, user, WorkspaceRole.ADMIN);
        memberRepository.save(member);

        // Audit Log
        auditLogService.log("CREATE_WORKSPACE", "Created workspace '" + workspace.getName() + "'", workspace.getId(), user);

        return convertToDto(workspace, user);
    }

    @Transactional(readOnly = true)
    public List<WorkspaceDto> getUserWorkspaces(User user) {
        if (user.isSuperAdmin()) {
            return workspaceRepository.findAll().stream()
                    .map(w -> convertToDto(w, user))
                    .collect(Collectors.toList());
        }
        return memberRepository.findByUser(user).stream()
                .map(WorkspaceMember::getWorkspace)
                .map(w -> convertToDto(w, user))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public WorkspaceDto getWorkspace(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));
        
        if (!user.isSuperAdmin() && !memberRepository.existsByWorkspaceAndUser(workspace, user)) {
            throw new SecurityException("You do not have access to this workspace");
        }

        return convertToDto(workspace, user);
    }

    @Transactional
    public WorkspaceMemberDto inviteMember(Long workspaceId, WorkspaceInviteRequest request, User sender) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        // Check if sender has permission to invite (OWNER or ADMIN)
        checkPermission(workspace, sender, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));

        User targetUser = userRepository.findByEmail(request.getEmail())
                .orElse(null);

        if (targetUser != null) {
            if (memberRepository.existsByWorkspaceAndUser(workspace, targetUser)) {
                throw new IllegalArgumentException("User is already a member of this workspace");
            }

            WorkspaceMember member = new WorkspaceMember(workspace, targetUser, request.getRole());
            member = memberRepository.save(member);

            // Notify target user
            notificationService.createNotification(
                    targetUser,
                    "You have been invited to join workspace '" + workspace.getName() + "' as " + request.getRole(),
                    NotificationType.INVITATION,
                    workspace
            );

            emailService.sendWorkspaceInvitationEmailExisting(
                    targetUser.getEmail(),
                    workspace.getName(),
                    request.getRole().toString(),
                    sender.getName(),
                    "http://localhost:5173/login?workspaceInvite=" + workspace.getId() + "&role=" + request.getRole()
            );

            // Audit Log
            auditLogService.log("INVITE_MEMBER", "Invited '" + targetUser.getName() + "' (" + targetUser.getEmail() + ") with role " + request.getRole(), workspace.getId(), sender);

            return convertToMemberDto(member);
        } else {
            emailService.sendWorkspaceInvitationEmailNew(
                    request.getEmail(),
                    workspace.getName(),
                    request.getRole().toString(),
                    sender.getName(),
                    "http://localhost:5173/login?signupInvite=" + workspace.getId() + "&role=" + request.getRole() + "&email=" + request.getEmail()
            );

            // Audit Log
            auditLogService.log("INVITE_MEMBER", "Invited new user '" + request.getEmail() + "' to register and join with role " + request.getRole(), workspace.getId(), sender);

            WorkspaceMemberDto dummyDto = new WorkspaceMemberDto();
            dummyDto.setId(-1L);
            dummyDto.setUserId(-1L);
            dummyDto.setUserName("Pending Registration");
            dummyDto.setUserEmail(request.getEmail());
            dummyDto.setRole(request.getRole());
            dummyDto.setJoinedAt(java.time.LocalDateTime.now());
            return dummyDto;
        }
    }

    @Transactional
    public WorkspaceMemberDto joinWorkspace(Long workspaceId, WorkspaceRole role, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        java.util.Optional<WorkspaceMember> existing = memberRepository.findByWorkspaceAndUser(workspace, user);
        if (existing.isPresent()) {
            return convertToMemberDto(existing.get());
        }

        WorkspaceMember member = new WorkspaceMember(workspace, user, role);
        member = memberRepository.save(member);

        // Notify and log
        notificationService.createNotification(
                user,
                "You have successfully joined workspace '" + workspace.getName() + "' as " + role,
                NotificationType.ROLE_CHANGE,
                workspace
        );

        auditLogService.log("JOIN_WORKSPACE", "Joined workspace as " + role, workspace.getId(), user);

        return convertToMemberDto(member);
    }

    @Transactional
    public void removeMember(Long workspaceId, Long userId, User sender) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        WorkspaceMember targetMember = memberRepository.findByWorkspaceAndUser(workspace, userRepository.getReferenceById(userId))
                .orElseThrow(() -> new IllegalArgumentException("Member not found in this workspace"));

        // Rules:
        // 1. Super Admins can remove anyone.
        // 2. Creator (Workspace Owner) can remove anyone except themselves (must transfer ownership first).
        // 3. Workspace ADMIN can remove MEMBERS and VIEWERS.
        // 4. Anyone can remove themselves (leave workspace) except Creator.
        boolean isSelfLeave = sender.getId().equals(userId);
        boolean isSenderCreator = workspace.getOwner().getId().equals(sender.getId());
        boolean isTargetCreator = workspace.getOwner().getId().equals(targetMember.getUser().getId());
        
        if (!sender.isSuperAdmin()) {
            WorkspaceMember senderMember = memberRepository.findByWorkspaceAndUser(workspace, sender)
                    .orElseThrow(() -> new SecurityException("You are not a member of this workspace"));

            if (isSelfLeave) {
                if (isSenderCreator) {
                    throw new IllegalArgumentException("Workspace creator cannot leave before transferring ownership");
                }
            } else {
                if (!isSenderCreator) {
                    if (senderMember.getRole() == WorkspaceRole.ADMIN) {
                        if (isTargetCreator || targetMember.getRole() == WorkspaceRole.ADMIN) {
                            throw new SecurityException("Workspace Admins cannot remove the Creator or other Admins");
                        }
                    } else {
                        throw new SecurityException("Insufficient permissions to remove members");
                    }
                }
            }
        }

        memberRepository.delete(targetMember);

        if (!isSelfLeave) {
            notificationService.createNotification(
                    targetMember.getUser(),
                    "You have been removed from workspace '" + workspace.getName() + "'",
                    NotificationType.ROLE_CHANGE,
                    workspace
            );
            emailService.sendWorkspaceRemovalEmail(
                    targetMember.getUser().getEmail(),
                    workspace.getName(),
                    targetMember.getUser().getName()
            );
        }
    }

    @Transactional
    public WorkspaceMemberDto updateMemberRole(Long workspaceId, Long userId, WorkspaceRole newRole, User sender) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        WorkspaceMember targetMember = memberRepository.findByWorkspaceAndUser(workspace, userRepository.getReferenceById(userId))
                .orElseThrow(() -> new IllegalArgumentException("Member not found in this workspace"));

        // Only Creator (Workspace Owner) or Super Admin can modify member roles.
        boolean isSenderCreator = workspace.getOwner().getId().equals(sender.getId());
        if (!sender.isSuperAdmin() && !isSenderCreator) {
            throw new SecurityException("Only the workspace creator can modify member roles");
        }

        if (newRole == WorkspaceRole.OWNER) {
            // Transfer ownership/creator rights
            workspace.setOwner(targetMember.getUser());
            workspaceRepository.save(workspace);
            
            targetMember.setRole(WorkspaceRole.ADMIN);
        } else {
            if (targetMember.getUser().getId().equals(workspace.getOwner().getId())) {
                throw new IllegalArgumentException("Cannot change role of workspace Creator. Transfer ownership first.");
            }
            targetMember.setRole(newRole);
        }

        WorkspaceMember updated = memberRepository.save(targetMember);

        // Notify member
        notificationService.createNotification(
                targetMember.getUser(),
                "Your role in workspace '" + workspace.getName() + "' has been updated to " + newRole,
                NotificationType.ROLE_CHANGE,
                workspace
        );

        return convertToMemberDto(updated);
    }

    @Transactional(readOnly = true)
    public List<WorkspaceMemberDto> getWorkspaceMembers(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        if (!user.isSuperAdmin() && !memberRepository.existsByWorkspaceAndUser(workspace, user)) {
            throw new SecurityException("You do not have access to this workspace");
        }

        return memberRepository.findByWorkspace(workspace).stream()
                .map(this::convertToMemberDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteWorkspace(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        // Only owner or super admin can delete a workspace
        if (!user.isSuperAdmin() && !workspace.getOwner().getId().equals(user.getId())) {
            throw new SecurityException("Only the workspace owner or a Super Admin can delete the workspace");
        }

        // Delete all members mapping
        List<WorkspaceMember> members = memberRepository.findByWorkspace(workspace);
        memberRepository.deleteAll(members);

        // Audit Log
        auditLogService.log("DELETE_WORKSPACE", "Deleted workspace '" + workspace.getName() + "'", workspaceId, user);

        // Delete workspace
        workspaceRepository.delete(workspace);
    }

    public WorkspaceRole getMemberRole(Long workspaceId, User user) {
        if (user.isSuperAdmin()) {
            return WorkspaceRole.OWNER; // Super Admin has ultimate power
        }
        Workspace workspace = workspaceRepository.getReferenceById(workspaceId);
        return memberRepository.findByWorkspaceAndUser(workspace, user)
                .map(WorkspaceMember::getRole)
                .orElseThrow(() -> new SecurityException("User is not a member of this workspace"));
    }

    public void checkPermission(Workspace workspace, User user, List<WorkspaceRole> allowedRoles) {
        if (user.isSuperAdmin()) {
            return;
        }
        WorkspaceMember member = memberRepository.findByWorkspaceAndUser(workspace, user)
                .orElseThrow(() -> new SecurityException("You are not a member of this workspace"));
        if (!allowedRoles.contains(member.getRole())) {
            throw new SecurityException("Insufficient permissions in this workspace. Required: " + allowedRoles);
        }
    }

    private WorkspaceDto convertToDto(Workspace workspace) {
        return convertToDto(workspace, null);
    }

    private WorkspaceDto convertToDto(Workspace workspace, User user) {
        long memberCount = memberRepository.countByWorkspace(workspace);
        WorkspaceRole role = WorkspaceRole.MEMBER;
        if (user != null) {
            if (user.isSuperAdmin() || workspace.getOwner().getId().equals(user.getId())) {
                role = WorkspaceRole.ADMIN;
            } else {
                role = memberRepository.findByWorkspaceAndUser(workspace, user)
                        .map(WorkspaceMember::getRole)
                        .orElse(WorkspaceRole.MEMBER);
            }
        }
        return new WorkspaceDto(
                workspace.getId(),
                workspace.getName(),
                workspace.getDescription(),
                workspace.getOwner().getId(),
                workspace.getOwner().getName(),
                workspace.getCreatedAt(),
                memberCount,
                role.name()
        );
    }

    private WorkspaceMemberDto convertToMemberDto(WorkspaceMember m) {
        return new WorkspaceMemberDto(
                m.getId(),
                m.getUser().getId(),
                m.getUser().getName(),
                m.getUser().getEmail(),
                m.getRole(),
                m.getJoinedAt()
        );
    }
}
