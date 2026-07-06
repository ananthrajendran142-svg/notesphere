package com.notesphere.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.notesphere.dto.AiDtos.*;
import com.notesphere.model.*;
import com.notesphere.repository.CommentRepository;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.WorkspaceRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class GroqService {

    @Value("${groq.api.url}")
    private String apiUrl;

    @Value("${groq.api.key}")
    private String apiKey;

    @Value("${groq.api.model}")
    private String apiModel;

    private final NoteRepository noteRepository;
    private final CommentRepository commentRepository;
    private final WorkspaceRepository workspaceRepository;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public GroqService(NoteRepository noteRepository,
                       CommentRepository commentRepository,
                       WorkspaceRepository workspaceRepository) {
        this.noteRepository = noteRepository;
        this.commentRepository = commentRepository;
        this.workspaceRepository = workspaceRepository;
    }

    private boolean isApiKeyPlaceholder() {
        return apiKey == null || 
               apiKey.trim().isEmpty() || 
               apiKey.contains("PLACEHOLDER") || 
               apiKey.startsWith("YOUR_");
    }

    private String callGroq(String systemPrompt, String userPrompt) {
        if (isApiKeyPlaceholder()) {
            return "NoteSphere AI notice: The Groq API key is currently set to a placeholder. " +
                   "Please obtain a free key from console.groq.com and configure the GROQ_API_KEY in application.properties or your environment variables.\n\n" +
                   "[Local Mock Response]: Successfully parsed text. Your request would normally trigger Groq llama3-8b-8192 analysis here.";
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + apiKey);

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("model", apiModel);
            requestBody.put("temperature", 0.2);

            List<Map<String, String>> messages = new ArrayList<>();
            messages.add(Map.of("role", "system", "content", systemPrompt));
            messages.add(Map.of("role", "user", "content", userPrompt));
            requestBody.put("messages", messages);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(apiUrl + "/chat/completions", entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                return root.path("choices").get(0).path("message").path("content").asText();
            }
        } catch (Exception e) {
            System.err.println("Error calling Groq API: " + e.getMessage());
            return "Error interacting with NoteSphere AI. Details: " + e.getMessage();
        }
        return "Failed to receive a valid response from Groq AI service.";
    }

    public AiSummaryResponse summarizeNote(String content) {
        String cleanText = stripHtmlTags(content);
        if (cleanText.trim().isEmpty()) {
            return new AiSummaryResponse("Note is empty. Nothing to summarize.");
        }

        String systemPrompt = "You are a professional summarizer. Provide a concise, bulleted summary of the text provided by the user. Do not add conversational fluff.";
        String summaryText = callGroq(systemPrompt, cleanText);

        if (isApiKeyPlaceholder()) {
            summaryText = "[Summary Mock]\n- Critical items discussed: Setup workspace environment.\n- Action item: Define Spring Security configuration and database schemas.";
        }

        return new AiSummaryResponse(summaryText);
    }

    public AiTasksResponse extractTasks(String content) {
        String cleanText = stripHtmlTags(content);
        List<AiTaskDto> tasks = new ArrayList<>();

        if (cleanText.trim().isEmpty()) {
            return new AiTasksResponse(tasks);
        }

        String systemPrompt = "You are NoteSphere's intelligent task extractor. Carefully analyze the provided text and extract ALL actionable tasks, to-dos, assignments, action items, or things that need to be done. " +
                "Even if the text is informational or educational, try to identify implied tasks such as 'Learn X', 'Review Y', 'Practice Z', 'Set up environment for X', etc.\n\n" +
                "Rules:\n" +
                "1. Respond ONLY with a valid JSON array. No markdown, no backticks, no explanation text.\n" +
                "2. Each object in the array must have exactly these fields: 'task' (string, the action item), 'assignedTo' (string or null), 'deadline' (string or null).\n" +
                "3. If no explicit assignee is mentioned, set 'assignedTo' to null.\n" +
                "4. If no explicit deadline is mentioned, set 'deadline' to null.\n" +
                "5. The 'task' field must NEVER be null or empty — every entry must have a meaningful task description.\n" +
                "6. If you truly cannot find any tasks at all, return an empty array: []\n" +
                "7. Extract at least 2-5 tasks when possible by breaking down broad topics into actionable steps.\n\n" +
                "Example output:\n" +
                "[{\"task\":\"Finish database setup\",\"assignedTo\":\"Trishanth\",\"deadline\":\"Friday\"},{\"task\":\"Review API documentation\",\"assignedTo\":null,\"deadline\":null}]";

        String aiResult = callGroq(systemPrompt, cleanText);

        if (isApiKeyPlaceholder()) {
            tasks.add(new AiTaskDto("Finish database setup", "Trishanth", "Friday"));
            tasks.add(new AiTaskDto("Design dashboard layout", "Rahul", "Monday"));
            tasks.add(new AiTaskDto("Perform testing", "Team", "Next week"));
            return new AiTasksResponse(tasks);
        }

        try {
            // Attempt to clean JSON in case AI wrapped it in markdown codeblocks
            String cleaned = aiResult.trim();
            if (cleaned.contains("```json")) {
                cleaned = cleaned.substring(cleaned.indexOf("```json") + 7);
                cleaned = cleaned.substring(0, cleaned.indexOf("```"));
            } else if (cleaned.contains("```")) {
                cleaned = cleaned.substring(cleaned.indexOf("```") + 3);
                if (cleaned.contains("```")) {
                    cleaned = cleaned.substring(0, cleaned.indexOf("```"));
                }
            }
            cleaned = cleaned.trim();

            // Try to find JSON array if there's extra text around it
            if (!cleaned.startsWith("[")) {
                int bracketStart = cleaned.indexOf("[");
                int bracketEnd = cleaned.lastIndexOf("]");
                if (bracketStart >= 0 && bracketEnd > bracketStart) {
                    cleaned = cleaned.substring(bracketStart, bracketEnd + 1);
                }
            }

            JsonNode arrayNode = objectMapper.readTree(cleaned);
            if (arrayNode.isArray()) {
                for (JsonNode node : arrayNode) {
                    String taskText = node.path("task").asText(null);
                    // Skip entries with null or empty task text
                    if (taskText == null || taskText.trim().isEmpty() || "null".equalsIgnoreCase(taskText.trim())) {
                        continue;
                    }
                    tasks.add(new AiTaskDto(
                            taskText.trim(),
                            node.path("assignedTo").asText(null),
                            node.path("deadline").asText(null)
                    ));
                }
            }
        } catch (Exception e) {
            System.err.println("JSON parse error in task extractor: " + e.getMessage() + " | Raw AI response: " + aiResult);
            // Fallback: create a meaningful task from the content itself
            String fallbackTask = cleanText.length() > 100 ? cleanText.substring(0, 97) + "..." : cleanText;
            tasks.add(new AiTaskDto("Review: " + fallbackTask, null, null));
        }

        return new AiTasksResponse(tasks);
    }

    public AiQueryResponse askWorkspaceAssistant(Long workspaceId, String query) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        List<Note> notes = noteRepository.findByWorkspace(workspace);

        // Build workspace context
        StringBuilder context = new StringBuilder();
        context.append("Workspace Name: ").append(workspace.getName()).append("\n");
        context.append("Workspace Notes and Discussions Context:\n\n");

        for (Note note : notes) {
            context.append("Note ID: ").append(note.getId())
                    .append(" | Title: ").append(note.getTitle())
                    .append(" | Created By: ").append(note.getCreatedBy().getName()).append("\n")
                    .append("Content: ").append(stripHtmlTags(note.getContent())).append("\n");

            List<Comment> comments = commentRepository.findByNoteOrderByCreatedAtAsc(note);
            if (!comments.isEmpty()) {
                context.append("Comments/Discussion:\n");
                for (Comment c : comments) {
                    context.append(" - ").append(c.getUser().getName()).append(": ").append(c.getContent()).append("\n");
                }
            }
            context.append("----------------------------\n");
        }

        String systemPrompt = "You are NoteSphere's Workspace AI Assistant. You have access to notes and conversations within a workspace. " +
                "Answer the user's questions based on the provided workspace context. Answer clearly, professionally, and concisely. " +
                "Highlight key tasks, decisions, or owners mentioned.";

        String response = callGroq(systemPrompt, "Context:\n" + context.toString() + "\n\nUser Question:\n" + query);

        if (isApiKeyPlaceholder()) {
            response = "[AI Assistant Mock Response]\nBased on the workspace '" + workspace.getName() + "':\n" +
                    "- **Pending Tasks**: Trishanth has a deadline on Friday to finish database configurations.\n" +
                    "- **Decisions**: Real-time collaboration will run on STOMP WebSockets, and UI styling will follow a clean light Notion design.\n" +
                    "- **Note Count**: There are currently " + notes.size() + " notes in this workspace.";
        }

        return new AiQueryResponse(response);
    }

    public List<Long> performSemanticSearch(Long workspaceId, String query) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found"));

        List<Note> notes = noteRepository.findByWorkspace(workspace);
        if (notes.isEmpty()) {
            return Collections.emptyList();
        }

        if (isApiKeyPlaceholder()) {
            // Local fallback semantic search: keyword-based intersection
            List<Long> matchedIds = new ArrayList<>();
            String[] keywords = query.toLowerCase().split("\\s+");
            for (Note note : notes) {
                String fullText = (note.getTitle() + " " + note.getContent()).toLowerCase();
                for (String word : keywords) {
                    if (word.length() > 2 && fullText.contains(word)) {
                        matchedIds.add(note.getId());
                        break;
                    }
                }
            }
            // If nothing matched, just return the first two notes as demo
            if (matchedIds.isEmpty()) {
                for (int i = 0; i < Math.min(notes.size(), 2); i++) {
                    matchedIds.add(notes.get(i).getId());
                }
            }
            return matchedIds;
        }

        StringBuilder index = new StringBuilder();
        index.append("List of Notes in Workspace:\n");
        for (Note note : notes) {
            index.append("ID: ").append(note.getId())
                    .append(" | Title: ").append(note.getTitle())
                    .append(" | Excerpt: ").append(truncate(stripHtmlTags(note.getContent()), 150))
                    .append("\n");
        }

        String systemPrompt = "You are NoteSphere's semantic search router. Read the list of Note IDs, Titles, and Excerpts, " +
                "and compare them with the user's search query. Identify notes that match the search query's meaning/concept. " +
                "Respond ONLY with a JSON list of note IDs that match (most relevant first). Example output: [1, 4]\n" +
                "Do not add any additional explanations or markdown wrapping, just the raw JSON list.";

        String response = callGroq(systemPrompt, index.toString() + "\nSearch Query: " + query);
        List<Long> noteIds = new ArrayList<>();

        try {
            if (response.contains("```json")) {
                response = response.substring(response.indexOf("```json") + 7);
                response = response.substring(0, response.indexOf("```"));
            } else if (response.contains("```")) {
                response = response.substring(response.indexOf("```") + 3);
                response = response.substring(0, response.indexOf("```"));
            }
            response = response.trim();

            JsonNode listNode = objectMapper.readTree(response);
            if (listNode.isArray()) {
                for (JsonNode node : listNode) {
                    noteIds.add(node.asLong());
                }
            }
        } catch (Exception e) {
            System.err.println("JSON parse error in semantic search: " + e.getMessage() + " for content: " + response);
        }

        return noteIds;
    }

    private String stripHtmlTags(String html) {
        if (html == null) return "";
        // Simple HTML tag stripper
        return html.replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").trim();
    }

    private String truncate(String text, int length) {
        if (text == null) return "";
        if (text.length() <= length) return text;
        return text.substring(0, length) + "...";
    }

    public String transcribeAudio(byte[] audioBytes, String filename) {
        if (isApiKeyPlaceholder()) {
            return "This is a local mock transcription of your speech because the Groq API key is currently set to a placeholder. To enable actual voice recognition, please add a valid Groq API key to application.properties.";
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            headers.set("Authorization", "Bearer " + apiKey);

            org.springframework.util.MultiValueMap<String, Object> body = new org.springframework.util.LinkedMultiValueMap<>();
            
            org.springframework.core.io.ByteArrayResource fileResource = new org.springframework.core.io.ByteArrayResource(audioBytes) {
                @Override
                public String getFilename() {
                    return filename != null ? filename : "recording.webm";
                }
            };
            
            body.add("file", fileResource);
            body.add("model", "whisper-large-v3");

            HttpEntity<org.springframework.util.MultiValueMap<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity("https://api.groq.com/openai/v1/audio/transcriptions", entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                return root.path("text").asText();
            }
        } catch (Exception e) {
            System.err.println("Error calling Groq Whisper API: " + e.getMessage());
            return "Transcription failed. Details: " + e.getMessage();
        }
        return "Failed to receive transcription from Groq AI Whisper service.";
    }

    public String formatTranscript(String rawTranscript) {
        if (rawTranscript == null || rawTranscript.trim().isEmpty()) {
            return "";
        }
        if (isApiKeyPlaceholder()) {
            return "<p><strong>Meeting Notes Summary (Mock)</strong></p><ul><li>Discussed project timeline and security integrations.</li><li><strong>Action Item:</strong> Finalize JWT HttpOnly cookie settings by Friday.</li><li>Approved the transition to mobile segmented column views for Kanban board.</li></ul>";
        }

        String systemPrompt = "You are a professional meeting assistant. Clean up the following raw speech-to-text transcript. " +
                "Correct any grammatical mistakes, remove filler words (like 'um', 'uh', 'like'), and format it into clean, styled HTML content. " +
                "Use bullet points (<ul>, <li>), bold text (<strong>), and headings (<h2>, <h3>) to make it highly structured and readable. " +
                "If any action items or tasks are mentioned, highlight them in a separate section. " +
                "Return ONLY the clean, formatted HTML snippet ready for insertion. Do not write markdown, do not wrap in ```html backticks, and do not write any introductory or conclusion conversational text.";

        String aiResult = callGroq(systemPrompt, rawTranscript);
        
        // Clean markdown backticks if AI wrapped it
        String cleaned = aiResult.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("^```[a-zA-Z]*\\n", "").replaceAll("\\n```$", "");
        }
        return cleaned.trim();
    }
}
