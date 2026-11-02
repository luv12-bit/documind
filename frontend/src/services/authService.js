import { supabase } from "./supabase";

export function toUser(supabaseUser) {
  if (!supabaseUser) return null;
  return {
    id: supabaseUser.id,
    email: supabaseUser.email,
    name: supabaseUser.user_metadata?.name || supabaseUser.email?.split("@")[0] || "",
  };
}

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return { user: toUser(data.user), token: data.session.access_token };
}

/**
 * Returns { user, token }. If the Supabase project requires email confirmation,
 * no session is issued and token is null.
 */
export async function signup(name, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw new Error(error.message);
  return { user: toUser(data.user), token: data.session?.access_token ?? null };
}

export async function logout() {
  await supabase.auth.signOut();
}
