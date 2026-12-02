// @ts-check

/** @typedef {ReturnType<typeof import('./supabase-server').getSupabaseServerClient>} Supabase */

/** @param {Supabase} supabase @param {string} bucket @param {string} storagePath */
async function removeUnreferencedAttachment(supabase, bucket, storagePath) {
  // The attachments table stores paths relative to the attachments bucket.
  const { data, error } = await supabase.from("attachments")
    .select("id").eq("storage_path", storagePath).limit(1).maybeSingle();
  if (error) throw error;
  if (data) return;

  const { error: removeError } = await supabase.storage.from(bucket).remove([storagePath]);
  if (removeError) throw removeError;
}

/** @param {Supabase} supabase @param {string} bucket @param {string} storagePath */
async function cleanupRejectedReplyAttachment(supabase, bucket, storagePath) {
  try {
    await removeUnreferencedAttachment(supabase, bucket, storagePath);
  } catch {
    try {
      const { error } = await supabase.from("reply_attachment_cleanup_jobs").upsert(
        { bucket, storage_path: storagePath },
        { onConflict: "bucket,storage_path", ignoreDuplicates: true },
      );
      if (error) throw error;
    } catch {
      console.error("Could not queue rejected reply attachment cleanup.", { bucket, storagePath });
    }
  }
}

/** @param {Supabase} supabase */
async function runReplyAttachmentCleanup(supabase) {
  const { data: jobs, error } = await supabase.rpc("claim_reply_attachment_cleanup_jobs");
  if (error) throw error;

  const results = await Promise.allSettled(jobs.map(async (job) => {
    await removeUnreferencedAttachment(supabase, job.bucket, job.storage_path);
    const { error } = await supabase.from("reply_attachment_cleanup_jobs").delete()
      .eq("bucket", job.bucket).eq("storage_path", job.storage_path).eq("attempts", job.attempts);
    if (error) throw error;
  }));
  return { claimed: jobs.length, failed: results.filter((result) => result.status === "rejected").length };
}

module.exports = { cleanupRejectedReplyAttachment, runReplyAttachmentCleanup };
