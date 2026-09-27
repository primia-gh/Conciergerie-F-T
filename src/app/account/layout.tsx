import type { ReactNode } from "react";
import { requireRole } from "@/server/auth/guards";
import { CadreEspace } from "@/components/espace/cadre-espace";

/** « Mon compte » du Gérant, dans le cadre de son espace. */
export default async function AccountLayout({ children }: { children: ReactNode }) {
  const profile = await requireRole("admin");
  return <CadreEspace profile={profile}>{children}</CadreEspace>;
}
