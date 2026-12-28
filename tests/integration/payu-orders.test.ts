import { sql } from "drizzle-orm";
import { it, expect, vi } from "vitest";
import { loadEnvFile } from "../../scripts/load-env-file";
import { assertDevelopmentDatabase } from "../../scripts/development-branch";
import { beginOrder, reconcile, receipt } from "@/server/payments/paid-orders";

const mocks = vi.hoisted(()=>({db:vi.fn(),create:vi.fn(),check:vi.fn(),mail:vi.fn()}));
vi.mock("@/server/db",()=>({getDb:mocks.db}));
vi.mock("@/server/booking-mail",()=>({flushBookingMail:mocks.mail}));
vi.mock("@/server/payments/payu-live",()=>({
  liveMerchant:()=>"123",createLink:mocks.create,checkLink:mocks.check,invoiceFor:(id:string)=>"mock-"+id,
}));

it("reserves shared stock once, records a verified booking once and restores expired holds", async()=>{
  const url = loadEnvFile(".env.local").DATABASE_URL!;
  assertDevelopmentDatabase(url,"rga_app");
  vi.stubEnv("DATABASE_URL",url);
  const {getDb,closeDbForTests}=await vi.importActual<typeof import("@/server/db")>("@/server/db");
  const rollback = new Error("successful rollback");
  try {
    await getDb().transaction(async tx=>{
      mocks.db.mockReturnValue(tx);
      mocks.create.mockResolvedValue("https://example.invalid/link");
      await tx.execute(sql`update booking_availability set stock_grams=1000,accepting=true where crop='raktshali-rice'`);
      await tx.execute(sql`update retail_packs set price_paise=15000,freight_paise=10700,review_postage=false,revision=3
        where crop='raktshali-rice' and grams=500`);
      const stock = async()=> (await tx.execute(sql`select stock_grams from booking_availability where crop='raktshali-rice'`))[0].stock_grams;
      const order = {key:crypto.randomUUID(),revision:3,grams:500,packs:1,pin:"325205",crop:"raktshali-rice",
        name:"Test only",phone:"9999999999",email:"test@example.org",language:"hi",address:"Dummy address",website:"",consent:"on",total:25700} as const;
      expect(await beginOrder({...order,total:1})).toMatchObject({error:"closed"});
      expect(await beginOrder(order)).toMatchObject({path:"https://example.invalid/link"});
      const id = mocks.create.mock.calls[0][0].id;
      expect(await beginOrder(order)).toMatchObject({path:"/order/"+id});
      expect(await stock()).toBe(500);
      expect(mocks.create).toHaveBeenCalledTimes(1);
      mocks.check.mockResolvedValueOnce({state:"paid"});
      await reconcile(id);
      await reconcile(id);
      expect(await receipt(id)).toMatchObject({state:"paid",status:"confirmed"});
      expect(mocks.mail).toHaveBeenCalledTimes(1);
      expect(await stock()).toBe(500);
      await beginOrder({...order,key:crypto.randomUUID()});
      expect(await stock()).toBe(0);
      expect(await beginOrder({...order,key:crypto.randomUUID()})).toMatchObject({error:"closed"});
      const expired = mocks.create.mock.calls[1][0].id;
      mocks.check.mockResolvedValueOnce({state:"expired"});
      await reconcile(expired);
      await reconcile(expired);
      expect(await stock()).toBe(500);
      expect(await receipt(expired)).toMatchObject({state:"expired",reference:null});
      mocks.create.mockRejectedValueOnce(new Error("timeout"));
      await beginOrder({...order,key:crypto.randomUUID()});
      expect(await stock()).toBe(500);
      throw rollback;
    });
  } catch(e) { if(e!==rollback) throw e; }
  finally { await closeDbForTests();vi.unstubAllEnvs(); }
});
