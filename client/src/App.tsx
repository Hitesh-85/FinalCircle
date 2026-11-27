import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';

// Page components
import { HomePage } from './pages/HomePage';
import { TournamentsListPage } from './pages/TournamentsListPage';
import { TournamentDetailPage } from './pages/TournamentDetailPage';
import { ParticipantHubPage } from './pages/ParticipantHubPage';
import { WatchLivePage } from './pages/WatchLivePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { TeamPage } from './pages/TeamPage';
import { HostDashboardPage } from './pages/HostDashboardPage';
import { OrgDashboardPage } from './pages/OrgDashboardPage';
import { ResultEntryPage } from './pages/ResultEntryPage';
import { AdminPage } from './pages/AdminPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 30, // 30 seconds
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-amber-500 selection:text-black">
              <Navbar />
              <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/tournaments" element={<TournamentsListPage />} />
                  <Route path="/tournaments/:slug" element={<TournamentDetailPage />} />
                  <Route path="/tournaments/:slug/hub" element={<ParticipantHubPage />} />
                  <Route path="/tournaments/:slug/live" element={<WatchLivePage />} />
                  <Route path="/tournaments/:slug/results" element={<ResultEntryPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/teams" element={<TeamPage />} />
                  <Route path="/host" element={<HostDashboardPage />} />
                  <Route path="/org" element={<OrgDashboardPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                </Routes>
              </main>

              {/* Minimal esports footer */}
              <footer className="border-t border-zinc-900 bg-zinc-950/90 py-6 text-center text-xs text-zinc-500">
                <p>
                  FinalCircle &copy; 2026 &mdash; Built strictly for BGMI Battle Royale Esports.
                </p>
              </footer>
            </div>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
