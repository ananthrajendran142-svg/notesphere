package com.notesphere.service;

import com.notesphere.dto.NoteDtos.AttachmentDto;
import com.notesphere.model.*;
import com.notesphere.repository.AttachmentRepository;
import com.notesphere.repository.NoteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class FileStorageService {

    private final Path fileStorageLocation;
    private final AttachmentRepository attachmentRepository;
    private final NoteRepository noteRepository;
    private final WorkspaceService workspaceService;

    public FileStorageService(@Value("${file.upload-dir}") String uploadDir,
                              AttachmentRepository attachmentRepository,
                              NoteRepository noteRepository,
                              WorkspaceService workspaceService) {
        this.fileStorageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.attachmentRepository = attachmentRepository;
        this.noteRepository = noteRepository;
        this.workspaceService = workspaceService;
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    @Transactional
    public AttachmentDto storeFile(MultipartFile file, Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        // Check write permission
        workspaceService.checkPermission(note.getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER));

        String originalFileName = StringUtils.cleanPath(Objects.requireNonNull(file.getOriginalFilename()));
        String fileName = System.currentTimeMillis() + "_" + originalFileName;

        try {
            if (fileName.contains("..")) {
                throw new IllegalArgumentException("Filename contains invalid path sequence " + fileName);
            }

            // Create note-specific directory
            Path targetLocation = this.fileStorageLocation.resolve("notes").resolve(String.valueOf(noteId));
            Files.createDirectories(targetLocation);

            Path filePath = targetLocation.resolve(fileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            Attachment attachment = new Attachment(
                    note,
                    originalFileName,
                    filePath.toString(),
                    file.getContentType(),
                    file.getSize(),
                    user
            );
            attachment = attachmentRepository.save(attachment);

            return convertToDto(attachment);
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file " + fileName + ". Please try again!", ex);
        }
    }

    @Transactional(readOnly = true)
    public Resource loadFileAsResource(Long attachmentId, User user) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new IllegalArgumentException("File attachment not found"));

        // Check read permission (if user is not superadmin, check workspace membership)
        if (user != null && !user.isSuperAdmin()) {
            workspaceService.checkPermission(attachment.getNote().getWorkspace(), user, 
                List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        try {
            Path filePath = Paths.get(attachment.getFilePath());
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists()) {
                return resource;
            } else {
                throw new RuntimeException("File not found " + attachment.getFileName());
            }
        } catch (MalformedURLException ex) {
            throw new RuntimeException("File not found " + attachment.getFileName(), ex);
        }
    }

    @Transactional(readOnly = true)
    public List<AttachmentDto> getNoteAttachments(Long noteId, User user) {
        Note note = noteRepository.findById(noteId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found"));

        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(note.getWorkspace(), user, 
                List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MEMBER, WorkspaceRole.VIEWER));
        }

        return attachmentRepository.findByNote(note).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteAttachment(Long attachmentId, User user) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new IllegalArgumentException("File attachment not found"));

        // Permission: creator of attachment or workspace owner/admin
        boolean isCreator = attachment.getUploadedBy().getId().equals(user.getId());
        if (!user.isSuperAdmin() && !isCreator) {
            workspaceService.checkPermission(attachment.getNote().getWorkspace(), user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));
        }

        try {
            Path filePath = Paths.get(attachment.getFilePath());
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            System.err.println("Could not delete file from disk: " + e.getMessage());
        }

        attachmentRepository.delete(attachment);
    }

    private AttachmentDto convertToDto(Attachment a) {
        return new AttachmentDto(
                a.getId(),
                a.getNote().getId(),
                a.getFileName(),
                "/api/files/download/" + a.getId(), // Public API link
                a.getFileType(),
                a.getFileSize(),
                a.getUploadedBy().getId(),
                a.getUploadedBy().getName(),
                a.getCreatedAt()
        );
    }
}
