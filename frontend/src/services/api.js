import axios from "axios";
import { supabase } from "./supabase";

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || "http://localhost:4000"}/api`,
});

// Attach the current Supabase access token (auto-refreshed by supabase-js).
api.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Turns an axios error into an Error with the backend's message. */
export function toError(err) {
  const data = err.response?.data;
  let msg = data?.error;
  if (msg && typeof msg === "object") {
    msg =
      Object.values(msg.fieldErrors || {}).flat().join(", ") ||
      (msg.formErrors || []).join(", ") ||
      JSON.stringify(msg);
  }
  return new Error(msg || err.message || "Request failed");
}
