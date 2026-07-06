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

    @PostMapping("/api/notes/{noteId}/ai/voice-transcribe")
    public ResponseEntity<java.util.Map<String, String>> transcribeVoice(
            @PathVariable Long noteId,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        
        // Enforce membership check
        noteService.getNote(noteId, userDetails.getUser());
        
        try {
            byte[] bytes = file.getBytes();
            String rawTranscript = groqService.transcribeAudio(bytes, file.getOriginalFilename());
            String formattedHtml = groqService.formatTranscript(rawTranscript);
            
            java.util.Map<String, String> response = new java.util.HashMap<>();
            response.put("rawText", rawTranscript);
            response.put("formattedText", formattedHtml);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            java.util.Map<String, String> errResponse = new java.util.HashMap<>();
            errResponse.put("error", "Failed to process audio file: " + e.getMessage());
            return ResponseEntity.status(500).body(errResponse);
        }
    }
}
