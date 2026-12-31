import { apiRequest } from "./api";

export async function getDoctorProfile(id, signal) {
  const { data } = await apiRequest("/landing/doctors/" + encodeURIComponent(id), { signal });
  if (data?.id !== Number(id) || !Array.isArray(data.availability) || typeof data.fullName !== "string") {
    throw new Error("پاسخ پروفایل معتبر نیست.");
  }
  return data;
}

// Legacy API paths have no matching files in Vite's public directory.
const workshopImageAliases = new Map([
  ["images/workshop1.jpg", "images/avatar/kargah_maharathayezendegi.png"],
  ["images/workshop2.jpg", "images/avatar/kargah_khodshenasi.png"],
  ["images/workshop3.jpg", "images/avatar/kargah_maharathayezendegi.png"],
]);

function workshopImage(value) {
  if (typeof value !== "string") return null;
  const localImage = workshopImageAliases.get(value.replace(/^\//, ""));
  return localImage ? import.meta.env.BASE_URL + localImage : value;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasValidItems(items) {
  return (
    Array.isArray(items) &&
    items.every(
      (item) =>
        isObject(item) &&
        Number.isInteger(item.id) &&
        typeof item.title === "string",
    )
  );
}

export async function getLandingData(page="home") {
  const sections=page==="home"?["directory","workshops","podcasts","clinics","announcements","settings"]:
    ["announcements","settings",...(page==="doctors"?[]:[page])];
  const failed=[];
  const parts=await Promise.all(sections.map(async name=>{
    try{
      const {data}=await apiRequest(name==="directory"?"/landing/directory?size=3":"/landing/sections/"+name);
      if(!isObject(data)||(["workshops","podcasts"].includes(name)&&!hasValidItems(data[name])))throw new Error();
      return data;
    }catch{failed.push(name);return {};}
  }));
  const data=Object.assign({failed},...parts);
  const success=failed.length<sections.length;

  if (success !== true || !isObject(data)) {
    throw new Error("Invalid landing data.");
  }

  const workshops = data.workshops ?? [];
  const podcasts = data.podcasts ?? [];

  if (!hasValidItems(workshops) || !hasValidItems(podcasts)) {
    throw new Error("Invalid landing data.");
  }

  const socialMedia = isObject(data.socialMedia) ? data.socialMedia : {};

  return {
    ...data,
    workshops: workshops.map((workshop) => ({
      ...workshop,
      date: typeof workshop.date === "string" ? workshop.date : null,
      time: typeof workshop.time === "string" ? workshop.time : null,
      description:
        typeof workshop.description === "string" ? workshop.description : null,
      image: workshopImage(workshop.image),
      price: typeof workshop.price === "number" ? workshop.price : null,
      capacity: typeof workshop.capacity === "number" ? workshop.capacity : null,
      tags: Array.isArray(workshop.tags)
        ? workshop.tags.filter((tag) => typeof tag === "string")
        : [],
    })),
    podcasts: podcasts.map((podcast) => ({
      ...podcast,
      date: typeof podcast.date === "string" ? podcast.date : null,
      description:
        typeof podcast.description === "string" ? podcast.description : null,
      duration: typeof podcast.duration === "string" ? podcast.duration : null,
      episodes: typeof podcast.episodes === "number" ? podcast.episodes : null,
    })),
    socialMedia: Object.fromEntries(
      Object.entries(socialMedia).filter(([key, value]) => value === null || (typeof value === "string" && (["phone","phone2","email"].includes(key) || /^https:\/\//i.test(value)))),
    ),
  };
}
