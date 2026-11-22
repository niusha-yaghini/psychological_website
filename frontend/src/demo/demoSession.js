const key = "ravan-kook:demo-selection";
const ttl = 8 * 60 * 60 * 1000;

export function clearDemoSelection(storage) {
  storage.removeItem(key);
}

export function saveDemoSelection(storage, phone, now = Date.now()) {
  storage.setItem(key, JSON.stringify({ phone, expiresAt: now + ttl }));
}

export function readDemoSelection(storage, now = Date.now()) {
  try {
    const selection = JSON.parse(storage.getItem(key));
    if (typeof selection?.phone === "string" && Number.isFinite(selection.expiresAt) && selection.expiresAt > now) {
      return selection.phone;
    }
  } catch {
    // Invalid storage values are discarded.
  }
  clearDemoSelection(storage);
  return null;
}
