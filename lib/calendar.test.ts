import {it,expect} from "vitest";
import {schedule,links,ics,minutes,clock} from "./calendar";
const event={...schedule("2030-01-01","23:30","Asia/Kolkata",90)!,title:"Workshop, A; B\\C\n"+"☀".repeat(60),location:"Room & Hall",note:"Bring ID"};
it("converts through midnight and generates prefilled links",()=>{
  expect(event.end.toISOString()).toBe("2030-01-01T19:30:00.000Z");
  const {google,outlook}=links(event);
  expect(new URL(google).searchParams.get("dates")).toBe("20300101T180000Z/20300101T193000Z");
  expect(new URL(outlook).searchParams.get("enddt")).toBe(event.end.toISOString());
  expect(new URL(outlook).searchParams.get("location")).toBe(event.location);
});
it("escapes and folds UTF8 calendar lines",()=>{
  const file=ics(event,"abc");
  expect(file).toContain("SUMMARY:Workshop\\, A\\; B\\\\C\\n");
  expect(file).toContain("DTEND:20300101T193000Z\r\n");
  expect(file.split("\r\n").every(l=>Buffer.byteLength(l)<=75)).toBe(true);
});
it("rejects skipped and repeated local times",()=>{
  for(const [date,time] of [["2026-03-08","02:30"],["2026-11-01","01:30"]])expect(schedule(date,time,"America/New_York",60)).toBeUndefined();
});
it("supports supplied duration and midnight",()=>{
  expect(minutes("1 hour 30 minutes")).toBe(90);
  expect(clock("12 AM")).toBe("00:00");
  expect(clock("5")).toBe("");
  expect(schedule("2030-01-01","23:30","UTC",60)?.end.toISOString()).toBe("2030-01-02T00:30:00.000Z");
});
