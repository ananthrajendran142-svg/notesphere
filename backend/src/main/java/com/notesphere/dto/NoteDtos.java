package com.notesphere.dto;

import java.time.LocalDateTime;

public class NoteDtos {

    public static class NoteDto {
        private Long id;
        private String title;
        private String content;
        private Long workspaceId;
        private Long createdById;
        private String createdByName;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public NoteDto() {}

        public NoteDto(Long id, String title, String content, Long workspaceId, Long createdById, String createdByName, LocalDateTime createdAt, LocalDateTime updatedAt) {
            this.id = id;
            this.title = title;
            this.content = content;
            this.workspaceId = workspaceId;
            this.createdById = createdById;
            this.createdByName = createdByName;
            this.createdAt = createdAt;
            this.updatedAt = updatedAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }

        public Long getWorkspaceId() { return workspaceId; }
        public void setWorkspaceId(Long workspaceId) { this.workspaceId = workspaceId; }

        public Long getCreatedById() { return createdById; }
        public void setCreatedById(Long createdById) { this.createdById = createdById; }

        public String getCreatedByName() { return createdByName; }
        public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

        public LocalDateTime getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    }

    public static class NoteCreateRequest {
        private String title;
        private String content;

        public NoteCreateRequest() {}

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }

    public static class VersionHistoryDto {
        private Long id;
        private Long noteId;
        private String titleSnapshot;
        private String contentSnapshot;
        private Long createdById;
        private String createdByName;
        private LocalDateTime createdAt;

        public VersionHistoryDto() {}

        public VersionHistoryDto(Long id, Long noteId, String titleSnapshot, String contentSnapshot, Long createdById, String createdByName, LocalDateTime createdAt) {
            this.id = id;
            this.noteId = noteId;
            this.titleSnapshot = titleSnapshot;
            this.contentSnapshot = contentSnapshot;
            this.createdById = createdById;
            this.createdByName = createdByName;
            this.createdAt = createdAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getNoteId() { return noteId; }
        public void setNoteId(Long noteId) { this.noteId = noteId; }

        public String getTitleSnapshot() { return titleSnapshot; }
        public void setTitleSnapshot(String titleSnapshot) { this.titleSnapshot = titleSnapshot; }

        public String getContentSnapshot() { return contentSnapshot; }
        public void setContentSnapshot(String contentSnapshot) { this.contentSnapshot = contentSnapshot; }

        public Long getCreatedById() { return createdById; }
        public void setCreatedById(Long createdById) { this.createdById = createdById; }

        public String getCreatedByName() { return createdByName; }
        public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    }

    public static class AttachmentDto {
        private Long id;
        private Long noteId;
        private String fileName;
        private String filePath;
        private String fileType;
        private Long fileSize;
        private Long uploadedById;
        private String uploadedByName;
        private LocalDateTime createdAt;

        public AttachmentDto() {}

        public AttachmentDto(Long id, Long noteId, String fileName, String filePath, String fileType, Long fileSize, Long uploadedById, String uploadedByName, LocalDateTime createdAt) {
            this.id = id;
            this.noteId = noteId;
            this.fileName = fileName;
            this.filePath = filePath;
            this.fileType = fileType;
            this.fileSize = fileSize;
            this.uploadedById = uploadedById;
            this.uploadedByName = uploadedByName;
            this.createdAt = createdAt;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getNoteId() { return noteId; }
        public void setNoteId(Long noteId) { this.noteId = noteId; }

        public String getFileName() { return fileName; }
        public void setFileName(String fileName) { this.fileName = fileName; }

        public String getFilePath() { return filePath; }
        public void setFilePath(String filePath) { this.filePath = filePath; }

        public String getFileType() { return fileType; }
        public void setFileType(String fileType) { this.fileType = fileType; }

        public Long getFileSize() { return fileSize; }
        public void setFileSize(Long fileSize) { this.fileSize = fileSize; }

        public Long getUploadedById() { return uploadedById; }
        public void setUploadedById(Long uploadedById) { this.uploadedById = uploadedById; }

        public String getUploadedByName() { return uploadedByName; }
        public void setUploadedByName(String uploadedByName) { this.uploadedByName = uploadedByName; }

        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    }
}
