import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Import Pages (we will create these next)
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardLayout from './pages/DashboardLayout';
import WorkspaceDashboard from './pages/WorkspaceDashboard';
import NoteDetailsPage from './pages/NoteDetailsPage';
import AiWorkspaceAssistantPage from './pages/AiWorkspaceAssistantPage';
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage';
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage';
import WorkspaceKanbanPage from './pages/WorkspaceKanbanPage';
import ResetPassword from './pages/ResetPassword';

// Private Route Guard
const PrivateRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
};

// Super Admin Route Guard
const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  return user && user.isSuperAdmin ? children : <Navigate to="/" replace />;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Private Main Workspace Routes */}
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <DashboardLayout />
            </PrivateRoute>
          }
        >
          {/* Default home shows dashboard layout which guides user to a workspace */}
          <Route index element={
            <div className="flex flex-col items-center justify-center h-full text-center p-8 max-w-xl mx-auto">
              <span className="text-5xl mb-4">🪐</span>
              <h2 className="text-2xl font-bold text-notion-text mb-2">Welcome to NoteSphere</h2>
              <p className="text-notion-secondary text-sm mb-6">
                Create a new workspace or select one from the sidebar to start writing notes, collaborating, and tracking tasks.
              </p>
            </div>
          } />

          <Route path="workspaces/:workspaceId" element={<WorkspaceDashboard />} />
          <Route path="workspaces/:workspaceId/notes/:noteId" element={<NoteDetailsPage />} />
          <Route path="workspaces/:workspaceId/assistant" element={<AiWorkspaceAssistantPage />} />
          <Route path="workspaces/:workspaceId/analytics" element={<AnalyticsDashboardPage />} />
          <Route path="workspaces/:workspaceId/tasks" element={<WorkspaceKanbanPage />} />
          
          {/* Super Admin Dashboard */}
          <Route
            path="admin"
            element={
              <AdminRoute>
                <SuperAdminDashboardPage />
              </AdminRoute>
            }
          />
        </Route>

        {/* Fallback Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
