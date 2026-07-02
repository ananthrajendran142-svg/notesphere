package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.CommentDtos.*;
import com.notesphere.service.CommentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/api/notes/{noteId}/comments")
    public ResponseEntity<List<CommentDto>> getComments(@PathVariable Long noteId,
                                                        @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<CommentDto> list = commentService.getNoteCommentsThreaded(noteId, userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/api/notes/{noteId}/comments")
    public ResponseEntity<CommentDto> addComment(@PathVariable Long noteId,
                                                 @RequestBody CommentCreateRequest request,
                                                 @AuthenticationPrincipal UserDetailsImpl userDetails) {
        CommentDto dto = commentService.addComment(noteId, request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/api/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long commentId,
                                              @AuthenticationPrincipal UserDetailsImpl userDetails) {
        commentService.deleteComment(commentId, userDetails.getUser());
        return ResponseEntity.ok().build();
    }
}
