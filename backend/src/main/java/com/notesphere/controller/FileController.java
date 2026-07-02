package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.NoteDtos.AttachmentDto;
import com.notesphere.service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.List;

@RestController
public class FileController {

    private final FileStorageService fileStorageService;

    public FileController(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/api/notes/{noteId}/attachments")
    public ResponseEntity<AttachmentDto> uploadAttachment(@PathVariable Long noteId,
                                                           @RequestParam("file") MultipartFile file,
                                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AttachmentDto dto = fileStorageService.storeFile(file, noteId, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/api/notes/{noteId}/attachments")
    public ResponseEntity<List<AttachmentDto>> getAttachments(@PathVariable Long noteId,
                                                              @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<AttachmentDto> list = fileStorageService.getNoteAttachments(noteId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/api/files/download/{attachmentId}")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long attachmentId,
                                                 HttpServletRequest request) {
        // Public download endpoint so editor can load media src freely
        Resource resource = fileStorageService.loadFileAsResource(attachmentId, null);

        // Try to determine file's content type
        String contentType = null;
        try {
            contentType = request.getServletContext().getMimeType(resource.getFile().getAbsolutePath());
        } catch (IOException ex) {
            System.err.println("Could not determine file type: " + ex.getMessage());
        }

        // Fallback to default if content type could not be determined
        if (contentType == null) {
            contentType = "application/octet-stream";
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @DeleteMapping("/api/files/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Long attachmentId,
                                                 @AuthenticationPrincipal UserDetailsImpl userDetails) {
        fileStorageService.deleteAttachment(attachmentId, userDetails.getUser());
        return ResponseEntity.ok().build();
    }
}
