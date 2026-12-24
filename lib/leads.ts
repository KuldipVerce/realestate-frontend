import { supabase, type Database, type LeadStatus } from "@/lib/supabase";

export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export type OwnerPropertyLead =
  Database["public"]["Functions"]["get_my_property_leads"]["Returns"][number];

export type NewLead = Pick<
  Lead,
  "property_id" | "property_title" | "full_name" | "phone" | "email" | "message"
> &
  Partial<
    Pick<
      Lead,
      "lead_type" | "preferred_visit_date" | "preferred_visit_slot"
    >
  >;

export async function submitLead(lead: NewLead): Promise<void> {
  const { error } = await supabase.from("leads").insert(lead);

  if (error) {
    throw new Error(`Unable to send inquiry: ${error.message}`);
  }
}

export async function getLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load leads: ${error.message}`);
  }

  return data;
}

export async function getMyPropertyLeads(): Promise<OwnerPropertyLead[]> {
  const { data, error } = await supabase.rpc("get_my_property_leads");

  if (error) {
    throw new Error(`Unable to load your verified inquiries: ${error.message}`);
  }

  return data;
}

export async function updateLeadReview(
  leadId: string,
  adminUserId: string,
  status: LeadStatus,
  adminNotes: string,
): Promise<Lead> {
  const now = new Date().toISOString();
  const isReviewed = status !== "unverified";
  const { data, error } = await supabase
    .from("leads")
    .update({
      status,
      admin_notes: adminNotes.trim() || null,
      verified_at: isReviewed ? now : null,
      verified_by: isReviewed ? adminUserId : null,
      updated_at: now,
    })
    .eq("id", leadId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Unable to update lead: ${error.message}`);
  }

  return data;
}

export async function updateLeadNotes(
  leadId: string,
  adminNotes: string,
): Promise<Lead> {
  const { data, error } = await supabase
    .from("leads")
    .update({
      admin_notes: adminNotes.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", leadId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Unable to save admin notes: ${error.message}`);
  }

  return data;
}

export async function deleteLead(leadId: string): Promise<void> {
  const { error } = await supabase.from("leads").delete().eq("id", leadId);

  if (error) {
    throw new Error(`Unable to delete lead: ${error.message}`);
  }
}

export function getLeadStatusLabel(status: LeadStatus): string {
  switch (status) {
    case "verified":
      return "Verified";
    case "false_lead":
      return "False / Fake";
    case "unverified":
      return "Unverified";
  }
}
