import { useEffect, useState } from 'react';

interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/health`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as HealthResponse;
      })
      .then((data) => {
        if (active) {
          setHealth(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to reach server');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main
      style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        maxWidth: '640px',
        margin: '3rem auto',
        padding: '0 1rem',
        lineHeight: 1.6,
      }}
    >
      <h1>FinalCircle</h1>
      <p>BGMI Tournament Platform — Step 1 Workspace Ready</p>

      <section
        style={{
          marginTop: '1.5rem',
          padding: '1rem',
          borderRadius: '8px',
          border: '1px solid #d4d4d8',
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Backend Health</h2>
        {health ? (
          <p style={{ margin: 0, color: '#15803d' }}>
            Connected: <strong>{health.status}</strong> ({health.service}) at {health.timestamp}
          </p>
        ) : error ? (
          <p style={{ margin: 0, color: '#b91c1c' }}>Server not reachable ({error})</p>
        ) : (
          <p style={{ margin: 0 }}>Checking server...</p>
        )}
      </section>
    </main>
  );
}
