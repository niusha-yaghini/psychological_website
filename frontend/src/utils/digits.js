const persian = "۰۱۲۳۴۵۶۷۸۹";
const arabic = "٠١٢٣٤٥٦٧٨٩";

export function toEnglishDigits(value) {
  if (value == null) return value;
  return String(value).replace(/[۰-۹٠-٩]/g, d => String(Math.max(persian.indexOf(d), arabic.indexOf(d))));
}

export function toPersianDigits(value) {
  return toEnglishDigits(value)?.replace(/[0-9]/g, d => persian[Number(d)]) ?? value;
}
