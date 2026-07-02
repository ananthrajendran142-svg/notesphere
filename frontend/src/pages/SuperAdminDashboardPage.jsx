import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { Shield, Users, BookOpen, FileText, MessageSquare, History } from 'lucide-react';

const SuperAdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const statsResp = await adminAPI.getStats();
      setStats(statsResp.data);

      const logsResp = await adminAPI.getAuditLogs();
      setLogs(logsResp.data);
    } catch (err) {
      setError('Failed to load Super Admin portal data. Access Denied.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-xs text-notion-secondary">Loading Super Admin console...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center max-w-md mx-auto space-y-4">
        <span className="text-4xl">⚠️</span>
        <h2 className="text-sm font-bold text-notion-text">Authentication Error</h2>
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded p-3">{error}</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-8 max-w-4xl mx-auto space-y-8 text-xs text-notion-text pb-20 select-none">
      
      {/* Header */}
      <div className="border-b border-notion-border pb-4 flex items-center space-x-2">
        <Shield size={22} className="text-red-700" />
        <div>
          <h1 className="text-xl font-bold">Super Admin Dashboard</h1>
          <p className="text-[10px] text-notion-secondary mt-0.5">Platform-wide overview and statistics console</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[9px] uppercase font-semibold tracking-wider text-notion-secondary">Total Users</p>
            <p className="text-xl font-bold">{stats?.totalUsers}</p>
          </div>
          <div className="p-2 bg-red-50 text-red-700 rounded-lg">
            <Users size={15} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[9px] uppercase font-semibold tracking-wider text-notion-secondary">Workspaces</p>
            <p className="text-xl font-bold">{stats?.totalWorkspaces}</p>
          </div>
          <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
            <BookOpen size={15} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[9px] uppercase font-semibold tracking-wider text-notion-secondary">Platform Notes</p>
            <p className="text-xl font-bold">{stats?.totalNotes}</p>
          </div>
          <div className="p-2 bg-purple-50 text-purple-700 rounded-lg">
            <FileText size={15} />
          </div>
        </div>

        <div className="bg-white border border-notion-border rounded-lg p-4 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <p className="text-[9px] uppercase font-semibold tracking-wider text-notion-secondary">Comments</p>
            <p className="text-xl font-bold">{stats?.totalComments}</p>
          </div>
          <div className="p-2 bg-green-50 text-green-700 rounded-lg">
            <MessageSquare size={15} />
          </div>
        </div>
      </div>

      {/* Platform Audit Logs */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center space-x-2 pb-2 border-b border-notion-border">
          <History size={16} className="text-notion-secondary" />
          <h2 className="text-sm font-bold text-notion-text">Global Audit Logs (Activity History)</h2>
        </div>

        <div className="border border-notion-border rounded-lg overflow-hidden bg-white shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-notion-sidebar border-b border-notion-border text-notion-secondary text-[9px] font-bold uppercase tracking-wider">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">User</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-notion-border">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-notion-sidebar/40 transition-colors">
                  <td className="px-4 py-2.5 text-notion-secondary whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-notion-text">
                    {log.userName}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[8px] font-bold border ${
                      log.action.startsWith("CREATE") 
                        ? 'bg-green-50 text-green-700 border-green-200' 
                        : log.action.startsWith("DELETE")
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-notion-secondary">
                    {log.details}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-notion-secondary italic">
                    No activity logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboardPage;
