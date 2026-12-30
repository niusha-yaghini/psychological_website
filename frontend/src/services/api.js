const base = import.meta.env?.PROD ? '/api' : (import.meta.env?.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export async function apiRequest(endpoint, options = {}) {
  const timeout = AbortSignal.timeout(20000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  let response, result;
  try {
    response = await fetch(base + endpoint, {
      ...options, signal, credentials: "include",
      headers: { ...(options.body && { "Content-Type": "application/json" }), ...options.headers },
    });
    result = await response.json();
  } catch (cause) {
    if (options.signal?.aborted) throw cause;
    throw Object.assign(new Error(timeout.aborted ? "زمان درخواست به پایان رسید." :
      response ? "پاسخ سرور معتبر نیست." : "ارتباط با سرور برقرار نشد."), { status: response?.status, cause });
  }
  if (!response.ok || result?.success !== true) {
    const message = typeof result?.message === "string" && /[\u0600-\u06ff]/.test(result.message)
      ? result.message : "درخواست انجام نشد. دوباره تلاش کنید.";
    throw Object.assign(new Error(message), { code: result?.code, status: response.status });
  }
  return result;
}
