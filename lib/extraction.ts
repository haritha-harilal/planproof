import { z } from "zod";

const claim = z.object({
  field: z.enum(["Event", "Date", "Time", "Timezone", "Location", "Duration", "Requirement", "Cancellation"]),
  value: z.string(),
  source: z.number().int(),
  quote: z.string(),
  kind: z.enum(["confirmed", "uncertain", "conflict"]),
});
export const extraction = z.object({
  events: z.array(z.object({ claims: z.array(claim) })),
});

export function sentences(text: string) {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  return Array.from(segmenter.segment(text), ({ segment, index }) => ({
    start: index + segment.length - segment.trimStart().length,
    quote: segment.trim(),
  })).filter(x => x.quote).map((s,i) => ({...s, source:i+1, end:s.start+s.quote.length}));
}

export function verify(text: string, data: unknown) {
  const sources = sentences(text);
  const { events } = extraction.parse(data);
  if (events.length > 10) throw Error("Too many events");
  return events.map(({claims}) => {
    if (!claims.length || claims.length > 80) throw Error("Invalid claim count");
    const seen = new Set<string>();
    const facts = claims.sort((a,b) => a.source-b.source).map(item => {
      const s = sources[item.source-1];
      if (!s) throw Error("source-index");
      if (item.quote !== text.slice(s.start,s.end)) throw Error("source-quote");
      if (!item.value.trim() || !s.quote.includes(item.value) || item.value.length > 250) throw Error("source-value");
      const tentative = /[?]|\b(maybe|perhaps|might|possibly|tentative|unconfirmed|probably|i think|not sure)\b/i.test(s.quote);
      return {...item, ...s, kind: tentative ? "uncertain" as const : item.kind};
    }).filter(f => {
      const key = JSON.stringify([f.field,f.value,f.quote,f.kind]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return Array.from(new Set(facts.map(f => f.field)), field => {
      const history = facts.filter(f => f.field === field);
      const confirmed = history.filter(f => f.kind === "confirmed");
      const current = confirmed.at(-1);
      const pending = history.some(f => f.kind !== "confirmed" && f.source >= (current?.source ?? 0)) ||
        new Set(confirmed.filter(f => f.source === current?.source).map(f => f.value)).size > 1;
      return {field, history, current, pending};
    });
  });
}

export type Plan = ReturnType<typeof verify>[number];
