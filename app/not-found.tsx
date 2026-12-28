import type { Metadata } from "next";
import { NotFoundPage } from "@/components/errors/NotFoundPage";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <NotFoundPage what="page" text="The link may be old, so try a search instead." />;
}
