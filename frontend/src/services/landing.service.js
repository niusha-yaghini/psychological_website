import { apiRequest } from "./api";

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

export async function getLandingData() {
  const { success, data } = await apiRequest("/landing");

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
      image: typeof workshop.image === "string" ? workshop.image : null,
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
      Object.entries(socialMedia).filter(([, value]) => typeof value === "string" || value === null),
    ),
  };
}
