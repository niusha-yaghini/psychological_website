import { apiRequest } from "./api";

export async function adminRequest(path,{userId,body,signal}={}) {
  const response=await apiRequest("/admin/"+path,{signal,
    ...(userId && {headers:{"X-Account":String(userId)}}),
    ...(body && {method:"POST",body:JSON.stringify(body)})});
  return response.data;
}
