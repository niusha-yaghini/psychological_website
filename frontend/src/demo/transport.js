import {apiRequest} from "../services/api";
export async function loginDemo(phone) {
  if (!import.meta.env.DEV) throw new Error("ورود مجاز نیست.");
  const { data } = await apiRequest("/dev-auth/login", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
  if (!data || !["PATIENT", "DOCTOR"].includes(data.role) ||
      !Number.isInteger(data.userId) || !Number.isInteger(data.profileId)) {
    throw new Error("پاسخ ورود نمایشی نامعتبر است.");
  }
  return data;
}

export function sampleRequest(phone,path,options){
  return apiRequest("/dev-auth/"+path,{...options,headers:{"X-Demo-Phone":phone}});
}
