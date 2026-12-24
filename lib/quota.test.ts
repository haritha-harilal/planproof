import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {POST} from "../app/api/analyze/route";
import {reserve} from "./quota";
import {get,put,BlobPreconditionFailedError} from "@vercel/blob";

vi.mock("@vercel/blob",()=>({
  get:vi.fn(),put:vi.fn(),BlobPreconditionFailedError:class extends Error {}
}));

function send(country="IN",adultDemo=true,text="Fictional demo",origin="https://demo.test"){
  return POST(new Request("https://demo.test/api/analyze",{
    method:"POST",headers:{host:"demo.test",origin,"content-type":"application/json","x-vercel-ip-country":country},
    body:JSON.stringify({text,consent:true,adultDemo})
  }));
}
beforeEach(()=>{
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("GEMINI_API_KEY","fake");
  vi.stubEnv("BLOB_READ_WRITE_TOKEN","fake");
  vi.stubGlobal("fetch",vi.fn());
  vi.mocked(get).mockResolvedValue(null);
});
afterEach(()=>{
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
function stored(daily:number,burst:number,minute=Math.floor(Date.now()/60000)){
  const body=JSON.stringify({daily,burst,minute,day:Math.floor(minute/1440)});
  vi.mocked(get).mockImplementation(async()=>({
    statusCode:200,stream:new Response(body).body!,blob:{etag:"v1"}
  } as Awaited<ReturnType<typeof get>>));
}
it("rejects unknown regions, cross-site requests, previews and missing adult consent",async()=>{
  for(const c of ["","DE","GB","CH","FR","IN,GB"]) expect((await send(c)).status).toBe(403);
  expect((await send("IN",false)).status).toBe(400);
  expect((await send("IN",true,"demo","https://other.test")).status).toBe(403);
  vi.stubEnv("VERCEL_ENV","preview");
  expect((await send()).status).toBe(403);
  expect(get).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});
it("caps streamed JSON even without a length header",async()=>{
  expect((await send("IN",true,"x".repeat(80001))).status).toBe(413);
  expect(get).not.toHaveBeenCalled();
});
it("does not bypass missing or broken quota storage",async()=>{
  vi.mocked(get).mockRejectedValueOnce(Error("private detail"));
  const result=await send();
  expect(result.status).toBe(503);
  expect(await result.text()).not.toContain("private detail");
  vi.stubEnv("BLOB_READ_WRITE_TOKEN","");
  expect((await send()).status).toBe(503);
  expect(fetch).not.toHaveBeenCalled();
});
it("returns no-store and Retry-After without calling the model",async()=>{
  stored(4,4);
  const result=await send();
  expect(result.status).toBe(429);
  expect(result.headers.get("cache-control")).toBe("no-store");
  expect(Number(result.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(fetch).not.toHaveBeenCalled();
});
it("uses UTC daily windows and stores only aggregate counts",async()=>{
  stored(50,1,0);
  expect(await reserve(61000)).toBe(86339);
  expect(await reserve(86400000)).toBe(0);
  expect(put).toHaveBeenCalledWith("planproof/quota.json",JSON.stringify({day:1,minute:1440,daily:1,burst:1}),expect.objectContaining({access:"private",ifMatch:"v1"}));
});
it("refuses conflicting writes across instances",async()=>{
  stored(3,3,0);
  vi.mocked(put).mockRejectedValueOnce(new BlobPreconditionFailedError());
  expect((await Promise.all([reserve(1),reserve(1)])).sort()).toEqual([0,5]);
});
it("creates without overwrite and propagates provider throttling safely",async()=>{
  vi.mocked(fetch).mockResolvedValue(Response.json({retryDelay:"7s"},{status:429}));
  const result=await send();
  expect(put).toHaveBeenCalledWith("planproof/quota.json",expect.any(String),expect.objectContaining({allowOverwrite:false}));
  expect(result.headers.get("retry-after")).toBe("7");
  expect(fetch).toHaveBeenCalledTimes(1);
});
