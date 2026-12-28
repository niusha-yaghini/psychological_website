export const date = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "UTC", year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};


export const number = value => value?.toLocaleString("fa-IR");
export const matches = (item, query) => {
  const normalize = value => value.replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c]/g,"");
  return normalize([item.title, ...(item.tags || [])].join(" ")).includes(normalize(query));
};
export const mediaUrl = value => typeof value === "string" && /^(?:\/(?!\/)|https:\/\/)/.test(value) ? value : undefined;

export function dashboardPath(account) {
  return account?.limited ? "/professional" : account?.role === "PATIENT" ? "/patient-dashboard" : "/doctor-dashboard";
}
