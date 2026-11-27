import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, type User } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { Trophy } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await apiRequest<{ user: User; accessToken: string; refreshToken: string }>(
        '/auth/login',
        {
          method: 'POST',
          data: { email, password },
        },
      );

      login(data.accessToken, data.user, data.refreshToken);
      navigate('/');
    } catch (err: { message?: string } | unknown) {
      setError((err as { message?: string })?.message ?? 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  return (
    <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-2xl space-y-6">
      <div className="text-center space-y-2">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/30">
          <Trophy className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-black text-white">Log In to FinalCircle</h1>
        <p className="text-xs text-zinc-400">Access your squads, registrations, and tournaments.</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-400 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
        >
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>
      </form>

      {/* Quick Demo Logins for Placement Testing */}
      <div className="pt-4 border-t border-zinc-800 space-y-2">
        <span className="block text-[11px] text-zinc-500 uppercase font-semibold">
          Quick Demo Accounts:
        </span>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => fillDemo('admin@finalcircle.gg')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-left transition"
          >
            🛡️ Admin
          </button>
          <button
            type="button"
            onClick={() => fillDemo('owner@esportsarena.gg')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-left transition"
          >
            🏢 Org Owner
          </button>
          <button
            type="button"
            onClick={() => fillDemo('soul@finalcircle.gg')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-left transition"
          >
            🎮 Team Captain
          </button>
          <button
            type="button"
            onClick={() => fillDemo('scorer@esportsarena.gg')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-left transition"
          >
            📝 Scorekeeper
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-zinc-500">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="text-amber-400 font-semibold hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
