import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { TYPES_DOCUMENT, type ContenuDocument, type TypeDocument } from "@/lib/facturation";
import { VueDocument } from "./vue-document";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({ params }: PageProps<"/admin/facturation/[id]">) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: document } = await supabase
    .from("document_facturation")
    .select("id, type, numero, periode, contenu, emis_le, paye_le")
    .eq("id", id)
    .maybeSingle<{ id: string; type: string; numero: string; periode: string; contenu: ContenuDocument; emis_le: string; paye_le: string | null }>();
  if (!document || !(document.type in TYPES_DOCUMENT)) notFound();

  return (
    <VueDocument
      id={document.id}
      type={document.type as TypeDocument}
      numero={document.numero}
      periode={document.periode}
      contenu={document.contenu}
      emisLe={document.emis_le}
      payeLe={document.paye_le}
    />
  );
}
