/**
 * Runs in <head>, so the page never flashes the wrong colours. It adds the tag that colours the phone's
 * own bar, because one from Next.js follows the device and comes back when the screen changes.
 */
export const FIRST_PAINT = `(()=>{const d=document.documentElement;let s=null;try{s=localStorage.getItem("trip-theme")}catch{}
d.dataset.theme=s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
const m=document.createElement("meta");m.name="theme-color";m.content=d.dataset.theme==="dark"?"#060a11":"#e9eef5";document.head.append(m);
const h=+new Intl.DateTimeFormat("en-CA",{timeZone:"America/Toronto",hour:"2-digit",hourCycle:"h23"}).format();
d.dataset.part=h>=9&&h<16?"day":h>=20||h<5?"night":"edge"})()`;
