export const API_BASE_URL = (
    typeof __APP_API_BASE_URL__ !== 'undefined'
        ? __APP_API_BASE_URL__
        : 'http://127.0.0.1:8000'
).replace(/\/$/, '');

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export async function apiRequest<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const token = localStorage.getItem('wms_access_token');
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const detail =
            data.detail ||
            (typeof data === 'object' && Object.values(data).flat().join(' ')) ||
            `Request failed (${response.status})`;
        throw new ApiError(detail, response.status);
    }

    return data as T;
}