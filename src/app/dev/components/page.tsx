import { notFound } from "next/navigation";
import { DevComponentsShowcase } from "./showcase";

export default function DevComponentsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DevComponentsShowcase />;
}
