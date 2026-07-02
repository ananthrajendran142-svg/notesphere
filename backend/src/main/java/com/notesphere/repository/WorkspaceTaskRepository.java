package com.notesphere.repository;

import com.notesphere.model.Workspace;
import com.notesphere.model.WorkspaceTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkspaceTaskRepository extends JpaRepository<WorkspaceTask, Long> {
    List<WorkspaceTask> findByWorkspaceOrderByCreatedAtDesc(Workspace workspace);
}
