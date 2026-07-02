package com.notesphere.dto;

import java.util.ArrayList;
import java.util.List;

public class AiDtos {

    public static class AiQueryRequest {
        private String query;

        public AiQueryRequest() {}

        public String getQuery() { return query; }
        public void setQuery(String query) { this.query = query; }
    }

    public static class AiQueryResponse {
        private String response;

        public AiQueryResponse() {}

        public AiQueryResponse(String response) {
            this.response = response;
        }

        public String getResponse() { return response; }
        public void setResponse(String response) { this.response = response; }
    }

    public static class AiSummaryResponse {
        private String summary;

        public AiSummaryResponse() {}

        public AiSummaryResponse(String summary) {
            this.summary = summary;
        }

        public String getSummary() { return summary; }
        public void setSummary(String summary) { this.summary = summary; }
    }

    public static class AiTasksResponse {
        private List<AiTaskDto> tasks = new ArrayList<>();

        public AiTasksResponse() {}

        public AiTasksResponse(List<AiTaskDto> tasks) {
            this.tasks = tasks;
        }

        public List<AiTaskDto> getTasks() { return tasks; }
        public void setTasks(List<AiTaskDto> tasks) { this.tasks = tasks; }
    }

    public static class AiTaskDto {
        private String task;
        private String assignedTo;
        private String deadline;

        public AiTaskDto() {}

        public AiTaskDto(String task, String assignedTo, String deadline) {
            this.task = task;
            this.assignedTo = assignedTo;
            this.deadline = deadline;
        }

        public String getTask() { return task; }
        public void setTask(String task) { this.task = task; }

        public String getAssignedTo() { return assignedTo; }
        public void setAssignedTo(String assignedTo) { this.assignedTo = assignedTo; }

        public String getDeadline() { return deadline; }
        public void setDeadline(String deadline) { this.deadline = deadline; }
    }
}
