export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  return apiRequest<T>(path, { ...init, method: "GET" });
}

export async function apiPost<TResponse, TBody = unknown>(
  path: string,
  body?: TBody,
  init?: RequestInit
): Promise<TResponse> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  return apiRequest<TResponse>(path, {
    ...init,
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

export async function apiPostForm<TResponse>(path: string, body: FormData, init?: RequestInit): Promise<TResponse> {
  return apiRequest<TResponse>(path, {
    ...init,
    method: "POST",
    body
  });
}

export async function apiDelete<TResponse = void>(path: string, init?: RequestInit): Promise<TResponse> {
  return apiRequest<TResponse>(path, { ...init, method: "DELETE" });
}

export async function apiPut<TResponse, TBody = unknown>(
  path: string,
  body?: TBody,
  init?: RequestInit
): Promise<TResponse> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  return apiRequest<TResponse>(path, {
    ...init,
    method: "PUT",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

async function apiRequest<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(path, init);

  if (!response.ok) {
    throw new Error(`API request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
