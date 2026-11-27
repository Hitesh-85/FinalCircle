import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, UserX, Ban, Check, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

export function AdminPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'orgs' | 'reports' | 'actions'>('orgs');
  const [banUserId, setBanUserId] = useState('');
  const [banReason, setBanReason] = useState('');
  const [cancelTournId, setCancelTournId] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Verification queue
  const { data: pendingOrgs } = useQuery({
    queryKey: ['admin-pending-orgs'],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          name: string;
          description: string;
          owner: { displayName: string; email: string };
        }>
      >('/admin/organizations/queue'),
  });

  // Reports queue
  const { data: reports } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          targetType: string;
          targetId: string;
          reason: string;
          status: string;
          reporter: { displayName: string };
        }>
      >('/admin/reports'),
  });

  const verifyOrgMutation = useMutation({
    mutationFn: (variables: { orgId: string; status: 'VERIFIED' | 'REJECTED' }) =>
      apiRequest(`/admin/organizations/${variables.orgId}`, {
        method: 'PATCH',
        data: { status: variables.status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-orgs'] });
      setActionMsg('Organization status updated');
    },
  });

  const resolveReportMutation = useMutation({
    mutationFn: (variables: { reportId: string; status: 'RESOLVED' | 'DISMISSED' }) =>
      apiRequest(`/admin/reports/${variables.reportId}`, {
        method: 'PATCH',
        data: { status: variables.status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
  });

  const banUserMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/users/${banUserId}/ban`, {
        method: 'PATCH',
        data: { isBanned: true, reason: banReason },
      }),
    onSuccess: () => {
      setBanUserId('');
      setBanReason('');
      setActionMsg('User suspended successfully');
    },
  });

  const cancelTournamentMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/tournaments/${cancelTournId}`, {
        method: 'PATCH',
        data: { reason: cancelReason },
      }),
    onSuccess: () => {
      setCancelTournId('');
      setCancelReason('');
      setActionMsg('Tournament cancelled and removed');
    },
  });

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-center gap-2">
        <Shield className="w-6 h-6 text-red-500" />
        <h1 className="text-2xl font-black text-white">Platform Administrator Panel</h1>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-amber-400">
          {actionMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-zinc-800">
        <button
          onClick={() => setActiveTab('orgs')}
          className={`pb-2 text-xs font-bold border-b-2 transition ${
            activeTab === 'orgs'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400'
          }`}
        >
          Organization Verification Queue ({pendingOrgs?.length ?? 0})
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-2 text-xs font-bold border-b-2 transition ${
            activeTab === 'reports'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400'
          }`}
        >
          Reports Queue ({reports?.length ?? 0})
        </button>

        <button
          onClick={() => setActiveTab('actions')}
          className={`pb-2 text-xs font-bold border-b-2 transition ${
            activeTab === 'actions'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400'
          }`}
        >
          Moderation & Ban Actions
        </button>
      </div>

      {/* Tab 1: Organization Verification */}
      {activeTab === 'orgs' && (
        <div className="space-y-4">
          {pendingOrgs?.length === 0 ? (
            <p className="text-xs text-zinc-500 p-6 bg-zinc-900/40 rounded-xl text-center">
              No organizations currently pending verification.
            </p>
          ) : (
            pendingOrgs?.map((org) => (
              <div
                key={org.id}
                className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">{org.name}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {org.description ?? 'No description'}
                  </p>
                  <span className="text-[11px] text-zinc-500 block mt-1">
                    Owner: {org.owner.displayName} ({org.owner.email})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => verifyOrgMutation.mutate({ orgId: org.id, status: 'VERIFIED' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>

                  <button
                    onClick={() => verifyOrgMutation.mutate({ orgId: org.id, status: 'REJECTED' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950 border border-red-800 hover:bg-red-900 text-red-300 text-xs font-semibold"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Reports Queue */}
      {activeTab === 'reports' && (
        <div className="space-y-3">
          {reports?.length === 0 ? (
            <p className="text-xs text-zinc-500 p-6 bg-zinc-900/40 rounded-xl text-center">
              No pending reports.
            </p>
          ) : (
            reports?.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-bold text-amber-400 uppercase">{r.targetType}</span>
                  <p className="text-zinc-200 mt-1">{r.reason}</p>
                  <span className="text-zinc-500 text-[10px]">
                    Reported by {r.reporter.displayName}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      resolveReportMutation.mutate({ reportId: r.id, status: 'RESOLVED' })
                    }
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() =>
                      resolveReportMutation.mutate({ reportId: r.id, status: 'DISMISSED' })
                    }
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-xs font-medium"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Actions */}
      {activeTab === 'actions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Ban User */}
          <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-3">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-red-500" />
              <span>Ban User Account</span>
            </h3>
            <input
              type="text"
              placeholder="User UUID"
              value={banUserId}
              onChange={(e) => setBanUserId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
            />
            <input
              type="text"
              placeholder="Ban Reason (e.g. Exploiting room credentials)"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
            />
            <button
              onClick={() => banUserMutation.mutate()}
              disabled={!banUserId || !banReason}
              className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold disabled:opacity-50"
            >
              Suspend User
            </button>
          </div>

          {/* Remove Tournament */}
          <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-3">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
              <Ban className="w-4 h-4 text-red-500" />
              <span>Cancel & Remove Tournament</span>
            </h3>
            <input
              type="text"
              placeholder="Tournament UUID"
              value={cancelTournId}
              onChange={(e) => setCancelTournId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
            />
            <input
              type="text"
              placeholder="Removal Reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
            />
            <button
              onClick={() => cancelTournamentMutation.mutate()}
              disabled={!cancelTournId || !cancelReason}
              className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold disabled:opacity-50"
            >
              Cancel Tournament
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
