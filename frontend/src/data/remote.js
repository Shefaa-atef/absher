import { getSupabase } from "../lib/supabase.js";
import { device } from "./device.js";

async function getSessionOrThrow() {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  if (!data.session?.user) {
    throw new Error("Not signed in");
  }
  return data.session;
}

async function toUser(session) {
  if (!session?.user) return null;
  let profile = null;
  try {
    const { data } = await getSupabase()
      .from("profiles")
      .select("id, display_name, is_admin")
      .eq("id", session.user.id)
      .maybeSingle();
    profile = data;
  } catch {
    // Profile row missing or RLS blocked: the user is still signed in.
  }
  return {
    id: session.user.id,
    email: session.user.email,
    isAdmin: Boolean(profile?.is_admin),
    displayName: profile?.display_name ?? "",
  };
}

function normalizeBillFields(input = {}) {
  const mapped = {};

  if ("billerName" in input || "biller_name" in input) {
    mapped.biller_name = input.billerName ?? input.biller_name;
  }
  if ("category" in input) {
    mapped.category = input.category;
  }
  if ("amountCents" in input || "amount_cents" in input) {
    mapped.amount_cents = input.amountCents ?? input.amount_cents;
  }
  if ("currency" in input) {
    mapped.currency = input.currency ?? "JOD";
  }
  if ("dueDate" in input || "due_date" in input) {
    mapped.due_date = (input.dueDate ?? input.due_date) || null;
  }
  if ("reference" in input) {
    mapped.reference = input.reference ?? null;
  }
  if ("bio" in input) {
    mapped.bio = input.bio ?? null;
  }
  if ("story" in input) {
    mapped.story = input.story ?? null;
  }

  return mapped;
}

async function uploadProof(file, userId) {
  if (!file) return {};
  const ext =
    file.type === "application/pdf"
      ? "pdf"
      : file.name.split(".").pop() || "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await getSupabase()
    .storage.from("bill-proofs")
    .upload(path, file, { upsert: false });
  if (error) throw error;
  return {
    proof_path: path,
    proof_kind: file.type === "application/pdf" ? "pdf" : "image",
  };
}

async function triggerBillProcessing(billId, proofPath) {
  if (!billId) return null;
  try {
    const { data, error } = await getSupabase().functions.invoke(
      // "process-bill",
      "ProcessBill",
      {
        body: { billId, proofPath },
      },
    );
    if (error) {
      console.error("process-bill invoke error:", error);
      return null;
    }
    return data;
  } catch (err) {
    console.error("process-bill call failed:", err);
    return null;
  }
}

export const remote = {
  mode: "remote",

  auth: {
    async current() {
      const { data } = await getSupabase().auth.getSession();
      return toUser(data.session);
    },
    onChange(callback) {
      const { data } = getSupabase().auth.onAuthStateChange(
        (_event, session) => {
          toUser(session).then(callback);
        },
      );
      return () => data.subscription.unsubscribe();
    },
    async signInWithPassword(email, password) {
      const { data, error } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      return toUser(data.session);
    },
    async signUpWithPassword(email, password, displayName = "") {
      const { data, error } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: displayName ? { display_name: displayName.trim() } : {},
        },
      });
      if (error) throw error;
      return data;
    },
    async signIn(email, nextPath = "/me") {
      const { error } = await getSupabase().auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: new URL(nextPath, window.location.origin).toString(),
        },
      });
      if (error) throw error;
      return { mode: "link" };
    },
    async signOut() {
      const { error } = await getSupabase().auth.signOut();
      if (error) throw error;
    },
  },

  bills: {
    async feed() {
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return { bills: data ?? [] };
    },

    async get(id) {
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Bill not found");
      return { bill: data };
    },

    async getMany(ids) {
      if (!ids?.length) return { bills: [] };
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .in("id", ids)
        .eq("status", "open");
      if (error) throw error;
      return { bills: data ?? [] };
    },

    async mine() {
      const session = await getSessionOrThrow();
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .eq("requester_id", session.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return { bills: data ?? [] };
    },

    async create(input, file) {
      const session = await getSessionOrThrow();
      const proofFields = await uploadProof(file, session.user.id);
      const normalized = normalizeBillFields(input);

      const payload = {
        currency: "JOD",
        ...normalized,
        ...proofFields,
        requester_id: session.user.id,
        status: "pending_review",
      };

      const { data: bill, error } = await getSupabase()
        .from("bills")
        .insert(payload)
        .select("*")
        .single();
      if (error) throw error;

      const fnResult = await triggerBillProcessing(bill.id, bill.proof_path);
      return {
        bill: fnResult?.bill ?? bill,
        verification: fnResult?.verification,
      };
    },

    async update(id, input, file) {
      const session = await getSessionOrThrow();
      const proofFields = await uploadProof(file, session.user.id);
      const normalized = normalizeBillFields(input);

      const { data, error } = await getSupabase()
        .from("bills")
        .update({ ...normalized, ...proofFields })
        .eq("id", id)
        .eq("requester_id", session.user.id)
        .select("*")
        .single();
      if (error) throw error;

      if (proofFields.proof_path) {
        const fnResult = await triggerBillProcessing(
          data.id,
          proofFields.proof_path,
        );
        return {
          bill: fnResult?.bill ?? data,
          verification: fnResult?.verification,
        };
      }

      return { bill: data };
    },
  },
  async remove(id) {
    const session = await getSessionOrThrow();

    // نجلب الفاتورة أولاً لمعرفة مسار الصورة إن وُجد
    const { data: existing, error: fetchErr } = await getSupabase()
      .from("bills")
      .select("id, proof_path, requester_id")
      .eq("id", id)
      .eq("requester_id", session.user.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing) throw new Error("Bill not found");

    const pathsToRemove = [];
    if (existing.proof_path) pathsToRemove.push(existing.proof_path);
    pathsToRemove.push(`redacted/${session.user.id}/${id}.jpg`);

    if (pathsToRemove.length > 0) {
      await getSupabase()
        .storage.from("bill-proofs")
        .remove(pathsToRemove)
        .catch(() => {});
    }

    const { error: delErr } = await getSupabase()
      .from("bills")
      .delete()
      .eq("id", id)
      .eq("requester_id", session.user.id);

    if (delErr) throw delErr;
    return { ok: true, id };
  },

  reports: {
    async submit(billId, type, note) {
      const { data, error } = await getSupabase().functions.invoke(
        "submit-report",
        {
          body: { billId, type, note, clientId: device.clientId() },
        },
      );
      if (error) {
        if (error.context?.code === "duplicate") return "duplicate";
        if (error.context?.code === "rate") return "rate";
        throw error;
      }
      if (data?.code === "duplicate") return "duplicate";
      if (data?.code === "rate") return "rate";
      return "ok";
    },
    limits: { max: 5, windowMinutes: 10 },
  },

  notifications: {
    async list() {
      const session = await getSessionOrThrow();
      const { data, error } = await getSupabase()
        .from("notifications")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return { notifications: data ?? [] };
    },

    async markRead() {
      const session = await getSessionOrThrow();
      const { error } = await getSupabase()
        .from("notifications")
        .update({ read: true })
        .eq("user_id", session.user.id)
        .eq("read", false);
      if (error) throw error;
      return { ok: true };
    },

    async unreadCount() {
      const session = await getSessionOrThrow();
      const { count, error } = await getSupabase()
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", session.user.id)
        .eq("read", false);
      if (error) throw error;
      return count ?? 0;
    },
  },

  profile: {
    async get() {
      const session = await getSessionOrThrow();
      const { data, error } = await getSupabase()
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      return { profile: data };
    },

    async update(patch) {
      const session = await getSessionOrThrow();
      const { data, error } = await getSupabase()
        .from("profiles")
        .update(patch)
        .eq("id", session.user.id)
        .select("*")
        .single();
      if (error) throw error;
      return { profile: data };
    },
  },

  swipes: {
    async record(billId, direction) {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) return;
      await getSupabase()
        .from("swipes")
        .upsert(
          { payer_id: userId, bill_id: billId, direction },
          { onConflict: "payer_id,bill_id" },
        )
        .catch(() => {});
    },
  },

  admin: {
    async review() {
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .eq("status", "pending_review")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return { bills: data ?? [] };
    },

    async setStatus(id, status) {
      const { data, error } = await getSupabase()
        .from("bills")
        .update({ status })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return { bill: data };
    },

    async reports(show = "open") {
      let query = getSupabase()
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (show === "open") query = query.eq("resolved", false);
      const { data, error } = await query;
      if (error) throw error;
      return { reports: data ?? [] };
    },

    async resolve(id, resolution) {
      const { data, error } = await getSupabase()
        .from("reports")
        .update({ resolved: true, resolution })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return { report: data };
    },

    async bills() {
      const { data, error } = await getSupabase()
        .from("bills")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return { bills: data ?? [] };
    },

    async owners() {
      const { data, error } = await getSupabase()
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return { owners: data ?? [] };
    },

    async stats() {
      const { count: openBills } = await getSupabase()
        .from("bills")
        .select("*", { count: "exact", head: true })
        .eq("status", "open");
      const { count: pendingBills } = await getSupabase()
        .from("bills")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending_review");
      return {
        stats: { openBills: openBills ?? 0, pendingBills: pendingBills ?? 0 },
      };
    },
  },

  reset: null,
};
