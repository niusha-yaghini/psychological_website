import { apiRequest } from "./api";
import { protectedRequest } from "./auth.service";

export const transcript = id => apiRequest("/landing/podcasts/" + id + "/transcript");
export function comments(id, userId, before) {
  const path = "workshops/" + id + "/comments" + (before ? "?before=" + before : "");
  return userId ? protectedRequest(userId, path) : apiRequest("/landing/" + path);
}
export function changeComment(userId, payload) {
  const path = "workshops/comments" + (payload.commentId ? "/remove" : "");
  return protectedRequest(userId, path, {method:"POST", body:JSON.stringify(payload)});
}
