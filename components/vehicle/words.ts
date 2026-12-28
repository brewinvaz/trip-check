import type { Vehicle } from "@/lib/types";

export const nounFor = (mode: Vehicle["mode"]) => (mode === "streetcar" ? "streetcar" : "bus");
