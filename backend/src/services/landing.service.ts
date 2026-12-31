import { eligibleDoctor } from "./professional.js";
import { demoDatabaseEnabled } from "../config/demo.js";
import { prisma } from "../config/prisma.js";

import { clinicNow } from "../utils/clinicDates.js";
import { workshopStart } from "./workshop.service.js";

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

export async function getLandingData() {
  const now = clinicNow();
  const [doctors, workshops, podcasts, clinics, announcements, siteSettings] =
    await Promise.all([
      prisma.doctor.findMany({
        ...(!demoDatabaseEnabled() && { where: eligibleDoctor() }),
        select: {
          id: true,
          fullName: true,
          specialty: true,
          bio: true,
          image: true,
          experienceYears: true,
          pricePerHour: true,
          averageRating: true,
          ratingCount: true,
          approvedReviewCount: true,
        },
        orderBy: {
          id: "asc",
        },
      }),

      prisma.workshop.findMany({
        orderBy: {
          scheduledAt: "asc",
        },
      }),

      prisma.podcast.findMany({
        select: {id:true, title:true, description:true, publishedAt:true, durationSeconds:true, audioUrl:true, mediaLicense:true, coverImage:true, episodeNumber:true},
        where: { publishedAt: { lte: now } },
        orderBy: {
          publishedAt: "desc",
        },
      }),

      prisma.clinic.findMany({
        select: { id: true, name: true, address: true, phone: true, phone2: true, workingHours: true, additionalHours: true, mapLink: true },
        orderBy: {
          id: "asc",
        },
      }),

      prisma.announcement.findMany({where:{active:true},select:{id:true,message:true},orderBy:{id:"desc"}}),
      prisma.siteSettings.findUnique({
        where: {
          id: 1,
        },
      }),
    ]);

  return {
    doctors, announcements,

    workshops: workshops.map((workshop) => ({
      id: workshop.id,
      title: workshop.title,
      description: workshop.description,
      date: workshop.scheduledAt.toISOString(),
      time: workshop.startTime,
      location: workshop.location,
      price: workshop.price,
      capacity: workshop.capacity,
      registered: workshop.registered,
      image: workshop.image,
      tags: Array.isArray(workshop.tags) ? workshop.tags : [],
      syllabus: workshop.syllabus,
      isUpcoming: workshop.isUpcoming && (workshopStart(workshop) ?? workshop.scheduledAt) > now,
      registrationOpen: workshop.registrationOpen && workshop.isUpcoming && workshop.price === 0 &&
        (workshop.capacity ?? 0) > 0 && (workshopStart(workshop)?.valueOf() ?? 0) > +now,
    })),

    podcasts: podcasts.map((podcast, index) => ({
      id: podcast.id,
      title: podcast.title,
      description: podcast.description,
      date: podcast.publishedAt.toISOString(),
      duration: formatDuration(podcast.durationSeconds),
      audioUrl: (podcast.mediaLicense?.trim() || process.env.NODE_ENV !== "production") &&
        /^(?:\/(?!\/)|https:\/\/)[^\\\s]+$/i.test(podcast.audioUrl ?? "") ? podcast.audioUrl : null,
      mediaLicense: podcast.mediaLicense,
      coverImage: podcast.coverImage,
      episodes: podcast.episodeNumber,
      isLatest: index === 0,
    })),

    clinics,

    socialMedia: {
      instagram: siteSettings?.instagram ?? null,
      telegram: siteSettings?.telegram ?? null,
      whatsapp: siteSettings?.whatsapp ?? null,
      youtube: siteSettings?.youtube ?? null,
      email: siteSettings?.email ?? null,
      phone: siteSettings?.phone ?? null,
      phone2: siteSettings?.phone2 ?? null,
    },
  };
}
