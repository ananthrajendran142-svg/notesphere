package com.notesphere.dto;

import java.time.LocalDateTime;

public class WorkspaceTaskDtos {

    public static class WorkspaceTaskDto {
        private Long id;
        private String title;
        private String description;
        private String status;
        private Long assignedUserId;
        private String assignedUserName;
        private Long createdByUserId;
        private String createdByUserName;
        private LocalDateTime createdAt;

        public WorkspaceTaskDto() {}

        public WorkspaceTaskDto(Long id, String title, String description, String status,
                               Long assignedUserId, String assignedUserName,
                               Long createdByUserId, String createdByUserName, LocalDateTime createdAt) {
            this.id = id;
            this.title = title;
            this.description = description;
            this.status = status;
            this.assignedUserId = assignedUserId;
            this.assignedUserName = assignedUserName;
            this.createdByUserId = createdByUserId;
            this.createdByUserName = createdByUserName;
            this.createdAt = createdAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public Long getAssignedUserId() { return assignedUserId; }
        public void setAssignedUserId(Long assignedUserId) { this.assignedUserId = assignedUserId; }

        public String getAssignedUserName() { return assignedUserName; }
        public void setAssignedUserName(String assignedUserName) { this.assignedUserName = assignedUserName; }

        public Long getCreatedByUserId() { return createdByUserId; }
        public void setCreatedByUserId(Long createdByUserId) { this.createdByUserId = createdByUserId; }

        public String getCreatedByUserName() { return createdByUserName; }
        public void setCreatedByUserName(String createdByUserName) { this.createdByUserName = createdByUserName; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    }

    public static class WorkspaceTaskCreateRequest {
        private String title;
        private String description;
        private String status; // defaults to TODO
        private Long assignedUserId;

        public WorkspaceTaskCreateRequest() {}

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public Long getAssignedUserId() { return assignedUserId; }
        public void setAssignedUserId(Long assignedUserId) { this.assignedUserId = assignedUserId; }
    }
}
