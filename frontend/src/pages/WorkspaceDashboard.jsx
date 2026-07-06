import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { workspaceAPI } from '../services/api';
import { Plus, UserCheck, Trash2, ShieldAlert, Award, UserX, Crown } from 'lucide-react';

const WorkspaceDashboard = () => {
  const { workspaceId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [myRole, setMyRole] = useState('VIEWER');
  
  // Forms & Actions
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkspaceData = async () => {
    setLoading(true);
    setError('');
    try {
      const wId = parseInt(workspaceId);
      const wsResp = await workspaceAPI.get(wId);
      setWorkspace(wsResp.data);

      const memResp = await workspaceAPI.getMembers(wId);
      setMembers(memResp.data);

      const roleResp = await workspaceAPI.getMyRole(wId);
      setMyRole(roleResp.data.role);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load workspace data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (workspaceId) {
      loadWorkspaceData();
    }
  }, [workspaceId]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      const response = await workspaceAPI.invite(workspaceId, inviteEmail, inviteRole);
      setMembers(prev => [...prev, response.data]);
      setInviteEmail('');
      alert('Successfully invited ' + inviteEmail);
    } catch (err) {
      alert('Invite failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRemoveMember = async (targetUserId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      await workspaceAPI.removeMember(workspaceId, targetUserId);
      setMembers(prev => prev.filter(m => m.userId !== targetUserId));
    } catch (err) {
      alert('Failed to remove member: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      const response = await workspaceAPI.updateRole(workspaceId, targetUserId, newRole);
      setMembers(prev => prev.map(m => m.userId === targetUserId ? response.data : m));
      // Re-load to sync owner changes if ownership was transferred
      if (newRole === 'OWNER') {
        loadWorkspaceData();
      }
    } catch (err) {
      alert('Role update failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!window.confirm('WARNING: Are you sure you want to DELETE this workspace permanently? All notes and history will be lost.')) return;
    try {
      await workspaceAPI.delete(workspaceId);
      navigate('/');
      window.location.reload();
    } catch (err) {
      alert('Failed to delete workspace: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-notion-secondary">
        Loading workspace dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-4">
        <span className="text-4xl">⚠️</span>
        <h2 className="text-lg font-bold text-notion-text">Workspace Error</h2>
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
        <button onClick={() => navigate('/')} className="px-4 py-2 bg-notion-text text-white text-xs rounded hover:bg-black">
          Back to Safety
        </button>
      </div>
    );
  }

  const isOwner = workspace?.ownerId === user?.id || (user && user.isSuperAdmin);
  const isOwnerOrAdmin = isOwner || myRole === 'ADMIN' || (user && user.isSuperAdmin);

  return (
    <div className="h-full overflow-y-auto p-8 max-w-4xl mx-auto space-y-8 text-xs text-notion-text pb-20">
      {/* Workspace Meta */}
      <div className="border-b border-notion-border pb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-notion-text">{workspace?.name}</h1>
          <p className="text-notion-secondary mt-1 max-w-2xl">{workspace?.description || 'No description provided.'}</p>
          <div className="flex items-center space-x-2 mt-3">
            <span className="bg-notion-hover text-notion-text px-2 py-0.5 rounded font-medium text-[10px]">
              Role: {myRole}
            </span>
            <span className="text-notion-secondary text-[10px]">
              Created on {workspace && new Date(workspace.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {isOwner && (
          <button
            onClick={handleDeleteWorkspace}
            className="flex items-center px-3 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 rounded transition-colors font-medium"
          >
            <Trash2 size={13} className="mr-1.5" />
            Delete Workspace
          </button>
        )}
      </div>

      {/* Member Administration */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Invite Form */}
        <div className="md:col-span-1 bg-notion-sidebar border border-notion-border rounded-lg p-5 space-y-4 self-start">
          <h2 className="text-sm font-semibold flex items-center">
            <Plus size={16} className="mr-1.5 text-notion-focus" />
            Invite Members
          </h2>
          {isOwnerOrAdmin ? (
            <form onSubmit={handleInvite} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-notion-secondary uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-notion-border rounded text-xs text-notion-text focus:outline-none focus:border-notion-focus"
                  placeholder="name@email.com"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-notion-secondary uppercase tracking-wider mb-1">
                  Assign Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2 border border-notion-border rounded bg-white text-xs text-notion-text focus:outline-none focus:border-notion-focus"
                >
                  <option value="ADMIN">Workspace Admin</option>
                  <option value="MEMBER">Workspace Member</option>
                  <option value="VIEWER">Workspace Viewer</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-notion-text hover:bg-black text-white rounded font-medium transition-colors"
              >
                Send Invitation
              </button>
            </form>
          ) : (
            <p className="text-[11px] text-notion-secondary italic">Only owners and admins can invite members.</p>
          )}
        </div>

        {/* Member Table */}
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-sm font-semibold flex items-center">
            <UserCheck size={16} className="mr-1.5" />
            Members List ({members.length})
          </h2>

          <div className="border border-notion-border rounded-lg overflow-x-auto bg-white">
            <table className="w-full text-left border-collapse min-w-[480px]">
              <thead>
                <tr className="bg-notion-sidebar border-b border-notion-border text-notion-secondary text-[10px] font-semibold uppercase tracking-wider">
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  {isOwnerOrAdmin && <th className="px-4 py-2.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-notion-border">
                {members.map(m => {
                  const isSelf = m.userId === user?.id;
                  const isOwnerMember = m.userId === workspace?.ownerId;
                  return (
                    <tr key={m.id} className="hover:bg-notion-sidebar/40 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{m.userName} {isSelf && <span className="text-[9px] bg-gray-100 text-gray-600 px-1 rounded ml-1">You</span>}</p>
                        <p className="text-[10px] text-notion-secondary">{m.userEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        {isOwner && !isSelf && !isOwnerMember ? (
                          <select
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.userId, e.target.value)}
                            className="border border-notion-border rounded px-1.5 py-0.5 text-[9px] font-semibold bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-200 focus:outline-none max-w-[85px] cursor-pointer"
                          >
                            <option value="OWNER">Owner</option>
                            <option value="ADMIN">Admin</option>
                            <option value="MEMBER">Member</option>
                            <option value="VIEWER">Viewer</option>
                          </select>
                        ) : (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                            m.userId === workspace?.ownerId ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            m.role === 'ADMIN' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            m.role === 'MEMBER' ? 'bg-green-50 text-green-700 border border-green-200' :
                            'bg-gray-50 text-gray-600 border border-gray-200'
                          }`}>
                            {m.role === 'OWNER' && <Crown size={10} className="mr-1" />}
                            {m.role}
                          </span>
                        )}
                      </td>
                      {isOwnerOrAdmin && (
                        <td className="px-4 py-3 text-right">
                          {!isSelf && !isOwnerMember && (
                            <button
                              onClick={() => handleRemoveMember(m.userId)}
                              className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                              title="Remove Member"
                            >
                              <UserX size={14} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceDashboard;
