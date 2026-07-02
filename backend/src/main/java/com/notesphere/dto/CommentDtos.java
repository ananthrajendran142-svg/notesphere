package com.notesphere.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class CommentDtos {

    public static class CommentDto {
        private Long id;
        private Long noteId;
        private Long userId;
        private String userName;
        private String userEmail;
        private String content;
        private Long parentId;
        private LocalDateTime createdAt;
        private List<CommentDto> replies = new ArrayList<>();

        public CommentDto() {}

        public CommentDto(Long id, Long noteId, Long userId, String userName, String userEmail, String content, Long parentId, LocalDateTime createdAt) {
            this.id = id;
            this.noteId = noteId;
            this.userId = userId;
            this.userName = userName;
            this.userEmail = userEmail;
            this.content = content;
            this.parentId = parentId;
            this.createdAt = createdAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getNoteId() { return noteId; }
        public void setNoteId(Long noteId) { this.noteId = noteId; }

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }

        public String getUserName() { return userName; }
        public void setUserName(String userName) { this.userName = userName; }

        public String getUserEmail() { return userEmail; }
        public void setUserEmail(String userEmail) { this.userEmail = userEmail; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }

        public Long getParentId() { return parentId; }
        public void setParentId(Long parentId) { this.parentId = parentId; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

        public List<CommentDto> getReplies() { return replies; }
        public void setReplies(List<CommentDto> replies) { this.replies = replies; }
    }

    public static class CommentCreateRequest {
        private String content;
        private Long parentId;

        public CommentCreateRequest() {}

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }

        public Long getParentId() { return parentId; }
        public void setParentId(Long parentId) { this.parentId = parentId; }
    }
}
