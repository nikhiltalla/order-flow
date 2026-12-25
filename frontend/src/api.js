let token;
export async function api(
  path,
  body,
  method = body === undefined ? "GET" : "POST",
) {
  const response = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-CSRF-TOKEN": token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const expired = [401, 403].includes(response.status) && path !== "login";
    if (expired) window.dispatchEvent(new Event("expired"));
    throw new Error(
      data?.message ||
        (expired
          ? "Session expired. Sign in again."
          : "Could not complete that request. Please retry."),
    );
  }
  if (path === "session") token = data.csrf;
  return data;
}
