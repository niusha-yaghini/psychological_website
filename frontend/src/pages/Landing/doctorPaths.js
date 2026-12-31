// Only carry a public identifier across authentication, never a redirect URL.
export function doctorPath(id) {
  return /^[1-9]\d{0,9}$/.test(id) && Number(id) <= 2147483647 ? "/doctors/" + id : "";
}

export function doctorReturn(search) {
  return doctorPath(new URLSearchParams(search).get("doctor"));
}

export function doctorQuery({ pathname, search }) {
  const id = /^\/doctors\/(\d+)\/?$/.exec(pathname)?.[1] ??
    new URLSearchParams(search).get("doctor");
  return doctorPath(id) ? "?doctor=" + id : "";
}
