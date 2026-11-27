import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, UserPlus, BadgeCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';

export function OrgDashboardPage() {
  const queryClient = useQueryClient();
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'SCOREKEEPER' | 'COMMENTATOR'>('SCOREKEEPER');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { data: myOrgs } = useQuery({
    queryKey: ['my-orgs'],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          name: string;
          status: string;
          members: Array<{
            id: string;
            role: string;
            user: { displayName: string; email: string };
          }>;
        }>
      >('/organizations/my'),
  });

  const inviteStaffMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${selectedOrgId}/members`, {
        method: 'POST',
        data: { userEmail: staffEmail, role: staffRole },
      }),
    onSuccess: () => {
      setStaffEmail('');
      setStatusMsg('Staff member invited successfully!');
      queryClient.invalidateQueries({ queryKey: ['my-orgs'] });
    },
    onError: (err: { message?: string }) => {
      setStatusMsg(err.message ?? 'Failed to invite staff');
    },
  });

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="text-2xl font-black text-white">Verified Organization Dashboard</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Manage esports staff roles (Scorekeepers, Commentators), live feeds, and official badges.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-amber-300">
          {statusMsg}
        </div>
      )}

      {/* Select Org */}
      <div className="space-y-4">
        {myOrgs?.map((org) => (
          <div
            key={org.id}
            className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-bold text-zinc-100">{org.name}</h2>
                {org.status === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified Badge
                  </span>
                )}
              </div>
              <span className="text-xs text-zinc-400 font-mono">Status: {org.status}</span>
            </div>

            {/* Staff Members List */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Staff Roster
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {org.members.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs space-y-1"
                  >
                    <span className="font-semibold text-zinc-200 block">{m.user.displayName}</span>
                    <span className="text-[10px] text-amber-400 font-mono block">{m.role}</span>
                    <span className="text-zinc-500 text-[10px] block">{m.user.email}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Invite Staff Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSelectedOrgId(org.id);
                inviteStaffMutation.mutate();
              }}
              className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-3"
            >
              <h4 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-amber-500" />
                <span>Invite Staff Member</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="User registered email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
                />

                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as 'SCOREKEEPER' | 'COMMENTATOR')}
                  className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200"
                >
                  <option value="SCOREKEEPER">Scorekeeper (Enters Match Results)</option>
                  <option value="COMMENTATOR">Commentator (Live Caster Feed)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={inviteStaffMutation.isPending}
                className="px-4 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
              >
                {inviteStaffMutation.isPending ? 'Inviting...' : 'Assign Role'}
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
