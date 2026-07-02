package com.notesphere.dto;

import java.util.ArrayList;
import java.util.List;

public class AnalyticsDtos {

    public static class AnalyticsDto {
        private long totalNotes;
        private long totalComments;
        private long totalMembers;
        private long activeUsersCount;
        private List<UserContributionDto> contributions = new ArrayList<>();
        private List<ActivityTrendDto> activityTrends = new ArrayList<>();

        public AnalyticsDto() {}

        public AnalyticsDto(long totalNotes, long totalComments, long totalMembers, long activeUsersCount, List<UserContributionDto> contributions, List<ActivityTrendDto> activityTrends) {
            this.totalNotes = totalNotes;
            this.totalComments = totalComments;
            this.totalMembers = totalMembers;
            this.activeUsersCount = activeUsersCount;
            this.contributions = contributions;
            this.activityTrends = activityTrends;
        }

        public long getTotalNotes() { return totalNotes; }
        public void setTotalNotes(long totalNotes) { this.totalNotes = totalNotes; }

        public long getTotalComments() { return totalComments; }
        public void setTotalComments(long totalComments) { this.totalComments = totalComments; }

        public long getTotalMembers() { return totalMembers; }
        public void setTotalMembers(long totalMembers) { this.totalMembers = totalMembers; }

        public long getActiveUsersCount() { return activeUsersCount; }
        public void setActiveUsersCount(long activeUsersCount) { this.activeUsersCount = activeUsersCount; }

        public List<UserContributionDto> getContributions() { return contributions; }
        public void setContributions(List<UserContributionDto> contributions) { this.contributions = contributions; }

        public List<ActivityTrendDto> getActivityTrends() { return activityTrends; }
        public void setActivityTrends(List<ActivityTrendDto> activityTrends) { this.activityTrends = activityTrends; }
    }

    public static class UserContributionDto {
        private Long userId;
        private String userName;
        private long notesCreated;
        private long commentsAdded;
        private long totalActions;

        public UserContributionDto() {}

        public UserContributionDto(Long userId, String userName, long notesCreated, long commentsAdded, long totalActions) {
            this.userId = userId;
            this.userName = userName;
            this.notesCreated = notesCreated;
            this.commentsAdded = commentsAdded;
            this.totalActions = totalActions;
        }

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }

        public String getUserName() { return userName; }
        public void setUserName(String userName) { this.userName = userName; }

        public long getNotesCreated() { return notesCreated; }
        public void setNotesCreated(long notesCreated) { this.notesCreated = notesCreated; }

        public long getCommentsAdded() { return commentsAdded; }
        public void setCommentsAdded(long commentsAdded) { this.commentsAdded = commentsAdded; }

        public long getTotalActions() { return totalActions; }
        public void setTotalActions(long totalActions) { this.totalActions = totalActions; }
    }

    public static class ActivityTrendDto {
        private String date; // Format: "yyyy-MM-dd"
        private long actionCount;

        public ActivityTrendDto() {}

        public ActivityTrendDto(String date, long actionCount) {
            this.date = date;
            this.actionCount = actionCount;
        }

        public String getDate() { return date; }
        public void setDate(String date) { this.date = date; }

        public long getActionCount() { return actionCount; }
        public void setActionCount(long actionCount) { this.actionCount = actionCount; }
    }
}
