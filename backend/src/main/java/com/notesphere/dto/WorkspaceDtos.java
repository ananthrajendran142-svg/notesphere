package com.notesphere.dto;

import com.notesphere.model.WorkspaceRole;
import java.time.LocalDateTime;

public class WorkspaceDtos {

    public static class WorkspaceDto {
        private Long id;
        private String name;
        private String description;
        private Long ownerId;
        private String ownerName;
        private LocalDateTime createdAt;
        private String userRole;
        private long memberCount;

        public WorkspaceDto() {}

        public WorkspaceDto(Long id, String name, String description, Long ownerId, String ownerName, LocalDateTime createdAt, long memberCount) {
            this(id, name, description, ownerId, ownerName, createdAt, memberCount, "MEMBER");
        }

        public WorkspaceDto(Long id, String name, String description, Long ownerId, String ownerName, LocalDateTime createdAt, long memberCount, String userRole) {
            this.id = id;
            this.name = name;
            this.description = description;
            this.ownerId = ownerId;
            this.ownerName = ownerName;
            this.createdAt = createdAt;
            this.memberCount = memberCount;
            this.userRole = userRole;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public Long getOwnerId() { return ownerId; }
        public void setOwnerId(Long ownerId) { this.ownerId = ownerId; }

        public String getOwnerName() { return ownerName; }
        public void setOwnerName(String ownerName) { this.ownerName = ownerName; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

        public long getMemberCount() { return memberCount; }
        public void setMemberCount(long memberCount) { this.memberCount = memberCount; }

        public String getUserRole() { return userRole; }
        public void setUserRole(String userRole) { this.userRole = userRole; }
    }

    public static class WorkspaceMemberDto {
        private Long id;
        private Long userId;
        private String userName;
        private String userEmail;
        private WorkspaceRole role;
        private LocalDateTime joinedAt;

        public WorkspaceMemberDto() {}

        public WorkspaceMemberDto(Long id, Long userId, String userName, String userEmail, WorkspaceRole role, LocalDateTime joinedAt) {
            this.id = id;
            this.userId = userId;
            this.userName = userName;
            this.userEmail = userEmail;
            this.role = role;
            this.joinedAt = joinedAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }

        public String getUserName() { return userName; }
        public void setUserName(String userName) { this.userName = userName; }

        public String getUserEmail() { return userEmail; }
        public void setUserEmail(String userEmail) { this.userEmail = userEmail; }

        public WorkspaceRole getRole() { return role; }
        public void setRole(WorkspaceRole role) { this.role = role; }

        public LocalDateTime getJoinedAt() { return joinedAt; }
        public void setJoinedAt(LocalDateTime joinedAt) { this.joinedAt = joinedAt; }
    }

    public static class WorkspaceCreateRequest {
        private String name;
        private String description;

        public WorkspaceCreateRequest() {}

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    public static class WorkspaceInviteRequest {
        private String email;
        private WorkspaceRole role;

        public WorkspaceInviteRequest() {}

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }

        public WorkspaceRole getRole() { return role; }
        public void setRole(WorkspaceRole role) { this.role = role; }
    }

    public static class RoleUpdateRequest {
        private WorkspaceRole role;

        public RoleUpdateRequest() {}

        public WorkspaceRole getRole() { return role; }
        public void setRole(WorkspaceRole role) { this.role = role; }
    }
}
