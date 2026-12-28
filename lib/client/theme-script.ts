/** Runs in <head>, so the page never flashes the wrong colours. */
export const FIRST_PAINT = `(()=>{const d=document.documentElement;let s=null;try{s=localStorage.getItem("trip-theme")}catch{}
d.dataset.theme=s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
const h=+new Intl.DateTimeFormat("en-CA",{timeZone:"America/Toronto",hour:"2-digit",hourCycle:"h23"}).format();
d.dataset.part=h>=9&&h<16?"day":h>=20||h<5?"night":"edge"})()`;
