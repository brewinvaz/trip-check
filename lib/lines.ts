/** The five rapid transit lines, in the order they are listed. */
export const LINES = [
  { id: "1", name: "Yonge-University", color: "#f8c800", textColor: "#2b2200" },
  { id: "2", name: "Bloor-Danforth", color: "#00843d", textColor: "#ffffff" },
  { id: "4", name: "Sheppard", color: "#a01b68", textColor: "#ffffff" },
  { id: "5", name: "Eglinton", color: "#d25600", textColor: "#ffffff" },
  { id: "6", name: "Finch West", color: "#6f777e", textColor: "#ffffff" },
] as const;

export const lineOf = (id: string) => LINES.find((line) => line.id === id);
