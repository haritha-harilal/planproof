import {it,expect} from "vitest";
import {clock} from "./calendar";
import {verify,sentences} from "./extraction";
import {suggest} from "./manual";
it.each(["3.30 PM","3.30 p.m.","3:30 P.M.","3.30pm"])("reads %s",raw=>{
 expect(clock(raw)).toBe("15:30");
 expect(clock(suggest(["Moved to "+raw]).fields.Time)).toBe("15:30");
});
function check(q:string,a:string){
 const text=q+"\n"+a;
 const quote=sentences(text)[1].quote;
 return verify(text,{events:[{claims:[{field:"Requirement",source:2,quote,value:a.includes("Yes")?"Yes":"No",kind:"confirmed"}]}]});
}
it("links both exact sentences",()=>{
 const f=check("Leo: Should we bring ID?","Maya: Yes. Moved to 3.30 PM.")[0][0].current;
 expect(f?.quote).toBe("Leo: Should we bring ID?");
 expect(f?.answer?.quote).toBe("Maya: Yes.");
 expect(f?.value).toBe("bring ID");
});
it.each([["Should we bring ID?","No."],["Should we not bring ID?","Yes."],["Is it Monday?","Yes."],["Should we bring ID?","Yes, but not today."],["Should we bring ID?","Yes. No ID needed."]])("does not create a task from %s %s",(q,a)=>{
 expect(check(q,a)).toEqual([]);
});
