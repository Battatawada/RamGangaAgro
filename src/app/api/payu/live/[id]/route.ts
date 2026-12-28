import { z } from "zod";
import { receiptPath, reconcile } from "@/server/payments/paid-orders";

// The gateway may post success, cancellation or failure. Ignore all supplied fields.
export async function POST(_req:Request, ctx:{params:Promise<{id:string}>}) {
  const {id} = await ctx.params;
  if (!z.uuidv4().safeParse(id).success) return new Response(null,{status:404});
  try { await reconcile(id); } catch { /* The background job retries. */ }
  return new Response(null,{status:303,headers:{
    Location:"https://rgagro.me"+receiptPath(id),"Cache-Control":"private, no-store",
    "Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow",
  }});
}
export const GET = POST;
