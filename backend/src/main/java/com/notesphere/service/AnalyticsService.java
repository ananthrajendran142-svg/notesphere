package com.notesphere.service;

import com.notesphere.dto.AnalyticsDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.CommentRepository;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.WorkspaceMemberRepository;
import com.notesphere.repository.WorkspaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final NoteRepository noteRepository;
    private final CommentRepository commentRepository;
    private final WorkspaceMemberRepository memberRepository;
    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceService workspaceService;

    public AnalyticsService(NoteRepository noteRepository,
                            CommentRepository commentRepository,
                            WorkspaceMemberRepository memberRepository,
                            WorkspaceRepository workspaceRepository,
                            WorkspaceService workspaceService) {
        this.noteRepository = noteRepository;
        this.commentRepository = commentRepository;
        this.memberRepository = memberRepository;
        this.workspaceRepository = workspaceRepository;
        this.workspaceService = workspaceService;
    }

    @Transactional(readOnly = true)
    public AnalyticsDto getWorkspaceAnalytics(Long workspaceId, User user) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        if (!user.isSuperAdmin()) {
            workspaceService.checkPermission(workspace, user, List.of(WorkspaceRole.OWNER, WorkspaceRole.ADMIN));
        }

        long notesCount = noteRepository.countByWorkspace(workspace);
        long commentsCount = commentRepository.countByWorkspace(workspace);
        long membersCount = memberRepository.countByWorkspace(workspace);

        // Fetch notes and comments to compute statistics
        List<Note> notes = noteRepository.findByWorkspace(workspace);
        List<Comment> comments = new ArrayList<>();
        for (Note n : notes) {
            comments.addAll(commentRepository.findByNoteOrderByCreatedAtAsc(n));
        }

        // Active Users: Unique users who contributed notes or comments
        Set<Long> contributorIds = new HashSet<>();
        notes.forEach(n -> contributorIds.add(n.getCreatedBy().getId()));
        comments.forEach(c -> contributorIds.add(c.getUser().getId()));
        long activeUsersCount = contributorIds.size();

        // Member contributions
        List<WorkspaceMember> members = memberRepository.findByWorkspace(workspace);
        List<UserContributionDto> contributions = new ArrayList<>();

        for (WorkspaceMember m : members) {
            long notesCreated = notes.stream().filter(n -> n.getCreatedBy().getId().equals(m.getUser().getId())).count();
            long commentsAdded = comments.stream().filter(c -> c.getUser().getId().equals(m.getUser().getId())).count();
            long totalActions = notesCreated + commentsAdded;
            
            contributions.add(new UserContributionDto(
                    m.getUser().getId(),
                    m.getUser().getName(),
                    notesCreated,
                    commentsAdded,
                    totalActions
            ));
        }
        contributions.sort(Comparator.comparingLong(UserContributionDto::getTotalActions).reversed());

        // 7-day activity trends
        List<ActivityTrendDto> activityTrends = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        
        for (int i = 6; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            String dateStr = date.format(formatter);
            
            long noteActions = notes.stream()
                    .filter(n -> n.getCreatedAt().toLocalDate().equals(date) || n.getUpdatedAt().toLocalDate().equals(date))
                    .count();
            
            long commentActions = comments.stream()
                    .filter(c -> c.getCreatedAt().toLocalDate().equals(date))
                    .count();

            activityTrends.add(new ActivityTrendDto(dateStr, noteActions + commentActions));
        }

        return new AnalyticsDto(
                notesCount,
                commentsCount,
                membersCount,
                activeUsersCount,
                contributions,
                activityTrends
        );
    }
}
