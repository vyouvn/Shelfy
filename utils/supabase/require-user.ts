import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function requireUser() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  // Safely access claims because data may be null.
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string") {
    redirect("/auth/login");
  }

  return { supabase, userId };
}
