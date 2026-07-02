package com.notesphere.repository;

import com.notesphere.model.Workspace;
import com.notesphere.model.Note;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NoteRepository extends JpaRepository<Note, Long> {
    List<Note> findByWorkspace(Workspace workspace);
    long countByWorkspace(Workspace workspace);
    List<Note> findByWorkspaceAndTitleContainingIgnoreCaseOrWorkspaceAndContentContainingIgnoreCase(
        Workspace w1, String titleQuery, Workspace w2, String contentQuery
    );
}
