import { FESTIVAL_CONFIG } from "@/config/festival";
import { supabase } from "@/lib/supabase";
import { Candidate, Entry, Team } from "@/types/database";
import { buildCandidateSlug } from "./adminApi";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;

export async function getMyAssignedTeam(teamId: string): Promise<Team | null> {
  const { data, error } = await supabase
    .from("teams")
    .select("*")
    .eq("id", teamId)
    .eq("tenant_id", TENANT_ID)
    .maybeSingle();
  if (error) throw error;
  return (data as Team | null) ?? null;
}

export async function getTeamCandidates(teamId: string): Promise<Candidate[]> {
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .eq("team_id", teamId)
    .order("chest_number", { ascending: true });
  if (error) throw error;
  return (data as Candidate[]) ?? [];
}

export async function createTeamCandidate(params: {
  festival_id: string;
  team_id: string;
  category_id: string;
  chest_number: string;
  full_name: string;
  full_name_ml?: string;
  full_name_ar?: string;
  phone?: string;
}): Promise<Candidate> {
  const slug = buildCandidateSlug(params.full_name, params.chest_number);
  const { data, error } = await supabase
    .from("candidates")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      team_id: params.team_id,
      category_id: params.category_id,
      chest_number: params.chest_number.trim(),
      slug,
      full_name: params.full_name.trim(),
      full_name_ml: params.full_name_ml?.trim() || null,
      full_name_ar: params.full_name_ar?.trim() || null,
      phone: params.phone?.trim() || null,
      is_terminated: false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Candidate;
}

export async function deleteTeamCandidate(id: string): Promise<void> {
  const { error } = await supabase
    .from("candidates")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function getTeamEntries(teamId: string): Promise<Entry[]> {
  const { data, error } = await supabase
    .from("entries")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .eq("team_id", teamId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as Entry[]) ?? [];
}

export async function createTeamEntry(params: {
  festival_id: string;
  team_id: string;
  item_id: string;
  candidate_id?: string | null;
  entry_kind: "individual" | "group";
  group_name?: string | null;
}): Promise<Entry> {
  const { data, error } = await supabase
    .from("entries")
    .insert({
      tenant_id: TENANT_ID,
      festival_id: params.festival_id,
      team_id: params.team_id,
      item_id: params.item_id,
      candidate_id: params.candidate_id ?? null,
      entry_kind: params.entry_kind,
      group_name: params.group_name?.trim() || null,
      checkin_status: "registered",
      is_verified: false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Entry;
}

export async function deleteTeamEntry(id: string): Promise<void> {
  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", id)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}
