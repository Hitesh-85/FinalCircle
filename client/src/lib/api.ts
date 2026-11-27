const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

interface RequestOptions extends RequestInit {
  data?: unknown;
}

export class ApiError extends Error {
  public status: number;
  public details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const token = localStorage.getItem('fc_token');

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let body = options.body;

  if (options.data !== undefined) {
    if (options.data instanceof FormData) {
      body = options.data;
      // Do not set Content-Type for FormData; browser sets multipart boundary automatically
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.data);
    }
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    body,
  });

  if (response.status === 204) {
    return {} as T;
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: { message: string; details?: unknown };
  };

  if (!response.ok) {
    const message = data.error?.message ?? `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data.error?.details);
  }

  return data as T;
}
