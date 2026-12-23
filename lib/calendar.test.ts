import {it,expect} from "vitest";
import {calendarDate,initialZone,weekday,schedule,links,ics,minutes,clock} from "./calendar";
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
it("uses the selected zone and strictly future starts",()=>{
 const now=Date.parse("2030-01-03T18:31:00Z");
 const day=(time:string,zone="Asia/Kolkata")=>calendarDate("Friday",time,zone,now);
 expect(day("00:02")).toBe("2030-01-04");
 expect(day("00:01")).toBe("2030-01-11");
 expect(day("00:00")).toBe("2030-01-11");
 expect(day("00:00","UTC")).toBe("2030-01-04");
 expect(day("")).toBe("2030-01-11");
 expect(weekday("2030-01-05")).toBe("Saturday");
 expect(initialZone("America/New_York")).toBe("America/New_York");
 expect(initialZone("CST")).toBe("");
});
it("preserves explicit dates and does not invent missing dates",()=>{
 for(const raw of ["2026-12-18","18 December 2026","December 18, 2026"])
   expect(calendarDate(raw,"","UTC",Date.now())).toBe("2026-12-18");
 for(const raw of ["","soon","02/03/2028","2026-02-30"])
   expect(calendarDate(raw,"","UTC",0)).toBe("");
});
