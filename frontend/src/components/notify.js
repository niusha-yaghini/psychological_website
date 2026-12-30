export function notify(message) {
  window.dispatchEvent(new CustomEvent("rk-feedback", { detail: message }));
}
