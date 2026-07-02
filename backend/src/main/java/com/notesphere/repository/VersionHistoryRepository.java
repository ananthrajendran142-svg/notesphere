package com.notesphere.repository;

import com.notesphere.model.Note;
import com.notesphere.model.VersionHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VersionHistoryRepository extends JpaRepository<VersionHistory, Long> {
    List<VersionHistory> findByNoteOrderByCreatedAtDesc(Note note);
}
