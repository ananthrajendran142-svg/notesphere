package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.AiDtos.*;
import com.notesphere.dto.NoteDtos.NoteDto;
import com.notesphere.service.GroqService;
import com.notesphere.service.NoteService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
public class AiController {

    private final GroqService groqService;
    private final NoteService noteService;
    private final com.notesphere.service.WorkspaceTaskService taskService;

    public AiController(GroqService groqService, NoteService noteService, com.notesphere.service.WorkspaceTaskService taskService) {
        this.groqService = groqService;
        this.noteService = noteService;
        this.taskService = taskService;
    }

    @PostMapping("/api/notes/{noteId}/ai/summarize")
    public ResponseEntity<AiSummaryResponse> summarizeNote(@PathVariable Long noteId,
                                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        NoteDto note = noteService.getNote(noteId, userDetails.getUser());
        AiSummaryResponse response = groqService.summarizeNote(note.getContent());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/notes/{noteId}/ai/extract-tasks")
    public ResponseEntity<AiTasksResponse> extractTasks(@PathVariable Long noteId,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AiTasksResponse response = taskService.extractAndSaveTasksFromNote(noteId, userDetails.getUser());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/api/workspaces/{workspaceId}/ai/assistant")
    public ResponseEntity<AiQueryResponse> askAssistant(@PathVariable Long workspaceId,
                                                       @RequestBody AiQueryRequest request,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        // Enforce membership check by retrieving workspace details
        noteService.getWorkspaceNotes(workspaceId, userDetails.getUser());
        AiQueryResponse response = groqService.askWorkspaceAssistant(workspaceId, request.getQuery());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/workspaces/{workspaceId}/ai/search")
    public ResponseEntity<List<NoteDto>> semanticSearch(@PathVariable Long workspaceId,
                                                       @RequestParam String query,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        // Enforce membership check
        noteService.getWorkspaceNotes(workspaceId, userDetails.getUser());
        List<Long> matchedIds = groqService.performSemanticSearch(workspaceId, query);
        
        List<NoteDto> result = new ArrayList<>();
        for (Long id : matchedIds) {
            try {
                result.add(noteService.getNote(id, userDetails.getUser()));
            } catch (Exception e) {
                // Ignore if note deleted or user lacks permission
            }
        }
        return ResponseEntity.ok(result);
    }
}
