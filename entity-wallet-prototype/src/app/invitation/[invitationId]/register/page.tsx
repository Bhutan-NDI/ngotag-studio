import type { Metadata } from "next";

import { RegisterAuthorityView } from "@/features/bicma/RegisterAuthorityView";

export const metadata: Metadata = { title: "Register the authority — NDI Studio" };

export default async function RegisterAuthorityPage({ params }: { params: Promise<{ invitationId: string }> }) {
  const { invitationId } = await params;
  return <RegisterAuthorityView id={invitationId} />;
}
