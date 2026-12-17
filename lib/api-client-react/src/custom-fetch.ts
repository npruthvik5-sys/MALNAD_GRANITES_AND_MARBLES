export async function customFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => "");
    let message = responseText || `Request failed with status ${response.status}`;

    if (responseText) {
      try {
        const parsed = JSON.parse(responseText) as { error?: string; message?: string };
        message = parsed.error || parsed.message || message;
      } catch {
        // Keep the plain-text response when it is not JSON.
      }
    }

    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return (await response.text()) as unknown as T;
}
