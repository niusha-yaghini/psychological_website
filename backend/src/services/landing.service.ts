import {z} from "zod";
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

export async function directory(input:unknown){
  const {q,specialty,order,page,size}=z.strictObject({
    q:z.string().trim().max(75).default(""),specialty:z.string().max(150).default(""),
    order:z.enum(["price","experience","name"]).default("name"),
    page:z.coerce.number().int().min(1).max(10000).default(1),size:z.coerce.number().int().min(1).max(24).default(12)
  }).parse(input);
  const active=demoDatabaseEnabled()?{}:eligibleDoctor();
  const where={...active,...(specialty&&{specialty}),...(q&&{AND:q.split(/\s+/).slice(0,8).map(term=>({
    OR:[{fullName:{contains:term}},{specialty:{contains:term}}]}))})};
  const sort=order==="price"?{pricePerHour:"asc" as const}:order==="experience"?{experienceYears:"desc" as const}:{fullName:"asc" as const};
  const [items,total,options]=await Promise.all([
    prisma.doctor.findMany({where,orderBy:[sort,{id:"asc"}],take:size,skip:(page-1)*size,select:{
      id:true,fullName:true,specialty:true,bio:true,image:true,experienceYears:true,pricePerHour:true,averageRating:true,ratingCount:true}}),
    prisma.doctor.count({where}),
    prisma.doctor.groupBy({by:["specialty"],where:active,orderBy:{specialty:"asc"},take:150})
  ]);
  return {doctors:items.map(d=>({...d,bio:d.bio?.slice(0,300)})),total,page,size,specialties:options.map(o=>o.specialty).filter(Boolean)};
}
export async function getLandingData(section="all") {
  const needs=(key:string)=>section==="all"||section===key;
  const now = clinicNow();
  const [doctors, workshops, podcasts, clinics, announcements, siteSettings] =
    await Promise.all([
      !needs("doctors")?[]:prisma.doctor.findMany({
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

      !needs("workshops")?[]:prisma.workshop.findMany({
        orderBy: {
          scheduledAt: "asc",
        },
      }),

      !needs("podcasts")?[]:prisma.podcast.findMany({
        select: {id:true, title:true, description:true, publishedAt:true, durationSeconds:true, audioUrl:true, mediaLicense:true, coverImage:true, episodeNumber:true},
        where: { publishedAt: { lte: now } },
        orderBy: {
          publishedAt: "desc",
        },
      }),

      !needs("clinics")?[]:prisma.clinic.findMany({
        select: { id: true, name: true, address: true, phone: true, phone2: true, workingHours: true, additionalHours: true, mapLink: true },
        orderBy: {
          id: "asc",
        },
      }),

      !needs("announcements")?[]:prisma.announcement.findMany({where:{active:true},select:{id:true,message:true},orderBy:{id:"desc"}}),
      !needs("settings")?null:prisma.siteSettings.findUnique({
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
