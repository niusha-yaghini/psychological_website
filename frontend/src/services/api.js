const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Invalid response from server.");
  }

  if (!response.ok || result.success === false) {
    const error = new Error(
      result.message || `Request failed with status ${response.status}`,
    );
    error.code = result.code;
    error.status = response.status;
    throw error;
  }

  return result;
}
