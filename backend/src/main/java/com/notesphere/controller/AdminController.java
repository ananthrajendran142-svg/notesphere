package com.notesphere.controller;

import com.notesphere.config.UserDetailsImpl;
import com.notesphere.model.*;
import com.notesphere.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final NoteRepository noteRepository;
    private final CommentRepository commentRepository;
    private final WorkspaceMemberRepository memberRepository;

    public AdminController(UserRepository userRepository,
                           WorkspaceRepository workspaceRepository,
                           NoteRepository noteRepository,
                           CommentRepository commentRepository,
                           WorkspaceMemberRepository memberRepository) {
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.noteRepository = noteRepository;
        this.commentRepository = commentRepository;
        this.memberRepository = memberRepository;
    }

    private void enforceSuperAdmin(UserDetailsImpl userDetails) {
        if (userDetails == null || !userDetails.getUser().isSuperAdmin()) {
            throw new SecurityException("Access denied. Super Admin privileges required.");
        }
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        enforceSuperAdmin(userDetails);
        List<User> users = userRepository.findAll();
        // Clear passwords before serializing
        users.forEach(u -> u.setPassword("[PROTECTED]"));
        return ResponseEntity.ok(users);
    }

    @DeleteMapping("/users/{userId}")
    @Transactional
    public ResponseEntity<Void> deleteUser(@PathVariable Long userId,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        enforceSuperAdmin(userDetails);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.isSuperAdmin() && userRepository.findAll().stream().filter(User::isSuperAdmin).count() <= 1) {
            throw new IllegalArgumentException("Cannot delete the only Super Admin on the platform.");
        }

        // Delete workspace member associations
        List<WorkspaceMember> memberships = memberRepository.findByUser(user);
        memberRepository.deleteAll(memberships);

        // Delete workspaces owned by this user
        List<Workspace> ownedWorkspaces = workspaceRepository.findByOwner(user);
        for (Workspace w : ownedWorkspaces) {
            memberRepository.deleteAll(memberRepository.findByWorkspace(w));
            workspaceRepository.delete(w);
        }

        userRepository.delete(user);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/workspaces")
    public ResponseEntity<List<Workspace>> getAllWorkspaces(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        enforceSuperAdmin(userDetails);
        return ResponseEntity.ok(workspaceRepository.findAll());
    }

    @DeleteMapping("/workspaces/{workspaceId}")
    @Transactional
    public ResponseEntity<Void> deleteWorkspace(@PathVariable Long workspaceId,
                                                @AuthenticationPrincipal UserDetailsImpl userDetails) {
        enforceSuperAdmin(userDetails);
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        // Delete all members mapping
        memberRepository.deleteAll(memberRepository.findByWorkspace(workspace));
        
        workspaceRepository.delete(workspace);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getPlatformStats(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        enforceSuperAdmin(userDetails);
        
        long totalUsers = userRepository.count();
        long totalWorkspaces = workspaceRepository.count();
        long totalNotes = noteRepository.count();
        long totalComments = commentRepository.count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("totalWorkspaces", totalWorkspaces);
        stats.put("totalNotes", totalNotes);
        stats.put("totalComments", totalComments);

        return ResponseEntity.ok(stats);
    }
}
