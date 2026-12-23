import {it,expect} from "vitest";
import {suggest} from "./manual";
it("preserves an edited weekday and applies the explicit update",()=>{
 const result=suggest(["Maya: Monday workshop, 4 PM in Room 204.","Leo: Should we bring ID?","Maya: Yes. Moved to 3:30 PM. Room 302 confirmed."]);
 expect(result.fields).toMatchObject({Date:"Monday",Time:"3:30 PM",Location:"Room 302",Requirement:"Bring ID"});
 expect(result.sources.Time).toBe(2);
});
it("keeps uncertain rooms unresolved and detects cancellation",()=>{
 const result=suggest(["Workshop in Room 204.","Maybe Room 302?","Workshop cancelled."]);
 expect(result.fields.Location).toBe("Room 204");
 expect(result.conflicts.has("Location")).toBe(true);
 expect(result.cancelled).toBe(true);
});
