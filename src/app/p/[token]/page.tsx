import type { Metadata } from "next";
import { PortalApp } from "@/components/borrower/portal-app";

// The link token is in the address, so keep this page out of search results and never send it as a referrer.
export const metadata: Metadata = {
  title: "Your loan account",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function BorrowerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PortalApp token={token} />;
}
