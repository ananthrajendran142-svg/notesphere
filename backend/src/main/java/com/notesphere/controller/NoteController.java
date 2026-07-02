package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.NoteDtos.*;
import com.notesphere.service.NoteService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.List;

@RestController
public class NoteController {

    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @GetMapping("/api/workspaces/{workspaceId}/notes")
    public ResponseEntity<List<NoteDto>> getNotes(@PathVariable Long workspaceId,
                                                  @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<NoteDto> list = noteService.getWorkspaceNotes(workspaceId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }
    @GetMapping("/api/notes/{noteId}/export/pdf")
public ResponseEntity<byte[]> exportPdf(
        @PathVariable Long noteId,
        @AuthenticationPrincipal UserDetailsImpl userDetails) {

    byte[] pdf = noteService.exportNoteAsPdf(noteId, userDetails.getUser());

    return ResponseEntity.ok()
            .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    "attachment; filename=note-" + noteId + ".pdf"
            )
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
}

    @PostMapping("/api/workspaces/{workspaceId}/notes")
    public ResponseEntity<NoteDto> createNote(@PathVariable Long workspaceId,
                                              @RequestBody NoteCreateRequest request,
                                              @AuthenticationPrincipal UserDetailsImpl userDetails) {
        NoteDto dto = noteService.createNote(workspaceId, request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/api/notes/{noteId}")
    public ResponseEntity<NoteDto> getNote(@PathVariable Long noteId,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        NoteDto dto = noteService.getNote(noteId, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @PutMapping("/api/notes/{noteId}")
    public ResponseEntity<NoteDto> updateNote(@PathVariable Long noteId,
                                              @RequestBody NoteCreateRequest request,
                                              @AuthenticationPrincipal UserDetailsImpl userDetails) {
        NoteDto dto = noteService.updateNote(noteId, request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/api/notes/{noteId}")
    public ResponseEntity<Void> deleteNote(@PathVariable Long noteId,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        noteService.deleteNote(noteId, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/api/notes/{noteId}/history")
    public ResponseEntity<List<VersionHistoryDto>> getHistory(@PathVariable Long noteId,
                                                              @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<VersionHistoryDto> list = noteService.getNoteHistory(noteId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/api/notes/{noteId}/restore/{versionId}")
    public ResponseEntity<NoteDto> restoreVersion(@PathVariable Long noteId,
                                                  @PathVariable Long versionId,
                                                  @AuthenticationPrincipal UserDetailsImpl userDetails) {
        NoteDto dto = noteService.restoreVersion(noteId, versionId, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }
}
