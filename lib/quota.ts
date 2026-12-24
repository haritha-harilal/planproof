import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { z } from "zod";

const path = "planproof/quota.json";
const count = z.int().nonnegative();
const counter = z.object({day:count,daily:count,minute:count,burst:count});

// The private object contains only aggregate counts. Stale writes cannot reserve a slot.
export async function reserve(now = Date.now()) {
  const minute = Math.floor(now / 60000);
  const day = Math.floor(minute / 1440);
  const previous = await get(path, {access:"private", useCache:false});
  if (previous && previous.statusCode !== 200) throw Error("Quota unavailable");
  const state = previous ? counter.parse(await new Response(previous.stream).json()) : null;
  if (state && state.minute > minute) return 60;
  const daily = state?.day === day ? state.daily : 0;
  const burst = state?.minute === minute ? state.burst : 0;
  if (daily >= 50) return Math.ceil(((day+1)*86400000-now)/1000);
  if (burst >= 4) return Math.ceil(((minute+1)*60000-now)/1000);
  try {
    await put(path, JSON.stringify({day,minute,daily:daily+1,burst:burst+1}), {
      access:"private", addRandomSuffix:false,
      allowOverwrite:!!previous, ifMatch:previous?.blob.etag,
      contentType:"application/json",
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return 5;
    throw error;
  }
  return 0;
}
