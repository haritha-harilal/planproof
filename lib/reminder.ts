export function speech(line:string){
  return line.replace(/^[^:\n]{1,32}:\s+/,"").trim();
}
export function answeredTask(question:string,answer:string){
  const match=speech(question).match(/^(?:should|must|can) (?:we|i) (bring [\w '-]+)\?$/i);
  if(!match || /\b(?:not|no|or|except|instead|never)\b/i.test(match[1]))return;
  if(!/^yes[.!]?$/i.test(speech(answer)))return;
  return match[1];
}
export const negativeTask=/\b(?:no|not|never|don['’]t|skip|without|instead|optional|unnecessary)\b/i;
