package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.dto.WorkspaceDtos.*;
import com.notesphere.model.WorkspaceRole;
import com.notesphere.service.WorkspaceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    public WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @PostMapping
    public ResponseEntity<WorkspaceDto> createWorkspace(@RequestBody WorkspaceCreateRequest request,
                                                        @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceDto dto = workspaceService.createWorkspace(request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @GetMapping
    public ResponseEntity<List<WorkspaceDto>> getWorkspaces(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<WorkspaceDto> list = workspaceService.getUserWorkspaces(userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkspaceDto> getWorkspace(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceDto dto = workspaceService.getWorkspace(id, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWorkspace(@PathVariable Long id,
                                                @AuthenticationPrincipal UserDetailsImpl userDetails) {
        workspaceService.deleteWorkspace(id, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/members")
    public ResponseEntity<List<WorkspaceMemberDto>> getMembers(@PathVariable Long id,
                                                               @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<WorkspaceMemberDto> list = workspaceService.getWorkspaceMembers(id, userDetails.getUser());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/{id}/invite")
    public ResponseEntity<WorkspaceMemberDto> inviteMember(@PathVariable Long id,
                                                           @RequestBody WorkspaceInviteRequest request,
                                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceMemberDto dto = workspaceService.inviteMember(id, request, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping("/{id}/members/{userId}")
    public ResponseEntity<Void> removeMember(@PathVariable Long id,
                                             @PathVariable Long userId,
                                             @AuthenticationPrincipal UserDetailsImpl userDetails) {
        workspaceService.removeMember(id, userId, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/members/{userId}/role")
    public ResponseEntity<WorkspaceMemberDto> updateRole(@PathVariable Long id,
                                                         @PathVariable Long userId,
                                                         @RequestBody RoleUpdateRequest request,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceMemberDto dto = workspaceService.updateMemberRole(id, userId, request.getRole(), userDetails.getUser());
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/{id}/my-role")
    public ResponseEntity<Map<String, String>> getMyRole(@PathVariable Long id,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceRole role = workspaceService.getMemberRole(id, userDetails.getUser());
        return ResponseEntity.ok(Map.of("role", role.name()));
    }

    @PostMapping("/{id}/join")
    public ResponseEntity<WorkspaceMemberDto> joinWorkspace(@PathVariable Long id,
                                                            @RequestParam WorkspaceRole role,
                                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WorkspaceMemberDto dto = workspaceService.joinWorkspace(id, role, userDetails.getUser());
        return ResponseEntity.ok(dto);
    }
}
