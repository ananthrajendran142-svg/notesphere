package com.notesphere.service;

import com.notesphere.dto.NoteDtos.NoteCreateRequest;
import com.notesphere.dto.NoteDtos.NoteDto;
import com.notesphere.model.*;
import com.notesphere.repository.NoteRepository;
import com.notesphere.repository.VersionHistoryRepository;
import com.notesphere.repository.WorkspaceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NoteServiceTest {

    @Mock
    private NoteRepository noteRepository;

    @Mock
    private WorkspaceRepository workspaceRepository;

    @Mock
    private WorkspaceService workspaceService;

    @Mock
    private VersionHistoryRepository versionHistoryRepository;

    @InjectMocks
    private NoteService noteService;

    private User user;
    private Workspace workspace;
    private NoteCreateRequest noteCreateRequest;

    @BeforeEach
    void setUp() {
        user = new User("Rahul", "rahul@example.com", "password", false);
        user.setId(1L);

        workspace = new Workspace("Engineers Space", "Desc", user);
        workspace.setId(10L);

        noteCreateRequest = new NoteCreateRequest();
        noteCreateRequest.setTitle("Sprint Planning");
        noteCreateRequest.setContent("<p>Sprint planning details</p>");
    }

    @Test
    void createNote_Success() {
        // Arrange
        when(workspaceRepository.findById(10L)).thenReturn(Optional.of(workspace));
        doNothing().when(workspaceService).checkPermission(eq(workspace), eq(user), any(List.class));
        when(noteRepository.save(any(Note.class))).thenAnswer(invocation -> {
            Note note = invocation.getArgument(0);
            note.setId(100L);
            return note;
        });

        // Act
        NoteDto createdNote = noteService.createNote(10L, noteCreateRequest, user);

        // Assert
        assertNotNull(createdNote);
        assertEquals(100L, createdNote.getId());
        assertEquals("Sprint Planning", createdNote.getTitle());
        assertEquals("<p>Sprint planning details</p>", createdNote.getContent());
        assertEquals(10L, createdNote.getWorkspaceId());
        
        verify(noteRepository, times(1)).save(any(Note.class));
        verify(versionHistoryRepository, times(1)).save(any(VersionHistory.class));
    }
}
