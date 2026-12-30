import { useLocation } from "react-router-dom";

export const designs = {
  "01": "طرح اولیه",
  "02": "تصویرسازی",
  "03": "پرندهٔ کارتونی",
  "04": "پرستو",
};

const publicPage = /^\/(?:doctors|workshops|podcasts)(?:\/|$)/;

export function usePreviewVersion() {
  const { pathname, search } = useLocation();
  if (pathname !== "/" && !publicPage.test(pathname)) return null;
  const version = new URLSearchParams(search).get("version");
  return Object.hasOwn(designs, version) ? version : null;
}

export function useDesign() {
  return usePreviewVersion() ?? "04";
}

export function previewHref(path, version) {
  if (!version || (path !== "/" && !publicPage.test(path))) return path;
  return path + "?version=" + version;
}
