import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/service";
import { SECTIONS_LOGEMENT, dernieresVersions, masquerCodes } from "@/lib/agent/fiches-modele";
import { JETON } from "@/lib/menages";
import { lirePhotos } from "@/server/gestion/photos";

type LogementRow = { id: string; nom: string; adresse: string; statut: string; heure_arrivee: string | null; heure_depart: string | null };
type FicheRow = { section: string; contenu: string; version: number };

/**
 * Livret d'accueil du voyageur. Page publique, sans connexion : un lien à lui
 * envoyer, accessible uniquement par une clé aléatoire et renouvelable,
 * jamais listée ni indexée.
 *
 * Utilise la clé de service (RLS réservée à l'admin, voir DECISIONS.md) parce
 * qu'un voyageur n'a pas de session : le filtre `statut = "actif"` et le
 * masquage des codes tiennent lieu de contrôle d'accès applicatif. Les photos
 * ne sont lues qu'après ce contrôle.
 */
async function lireLogementActif(jeton: string) {
  // L'adresse porte une clé aléatoire et renouvelable (`logement.jeton_guide`),
  // jamais l'identifiant du logement, qui apparaît ailleurs et ne se change pas.
  if (!JETON.test(jeton)) return null;

  const supabase = createServiceClient();
  const { data: logement } = await supabase
    .from("logement")
    .select("id, nom, adresse, statut, heure_arrivee, heure_depart")
    .eq("jeton_guide", jeton)
    .eq("statut", "actif")
    .maybeSingle<LogementRow>();
  if (!logement) return null;

  const { data: fiches } = await supabase.from("fiche_connaissance").select("section, contenu, version").eq("logement_id", logement.id).returns<FicheRow[]>();
  const parSection = new Map(dernieresVersions(fiches ?? []).map((f) => [f.section, f.contenu]));
  return { logement, parSection };
}

export async function generateMetadata({ params }: PageProps<"/guide/[id]">): Promise<Metadata> {
  const { id } = await params;
  const trouve = await lireLogementActif(id);
  const titre = trouve ? `${trouve.logement.nom} — Conciergerie F&T` : "Guide indisponible";
  return { title: { absolute: titre }, robots: { index: false, follow: false } };
}

export default async function GuideLogementPage({ params }: PageProps<"/guide/[id]">) {
  const { id } = await params;
  const trouve = await lireLogementActif(id);
  if (!trouve) notFound();
  const { logement, parSection } = trouve;
  const photos = (await lirePhotos("logement", [logement.id])).get(logement.id) ?? [];
  const [principale, ...autres] = photos;

  const sections = SECTIONS_LOGEMENT.map((s) => {
    const brut = parSection.get(s.cle);
    if (!brut || !brut.trim()) return null;
    const { contenu } = masquerCodes(brut);
    return { ...s, contenu };
  }).filter((s) => s !== null);

  const heures = [
    logement.heure_arrivee && `Arrivée à partir de ${logement.heure_arrivee.slice(0, 5).replace(":", " h ")}`,
    logement.heure_depart && `Départ avant ${logement.heure_depart.slice(0, 5).replace(":", " h ")}`,
  ].filter(Boolean);

  return (
    <main id="contenu" className="flex flex-1 flex-col">
      {/* ── En-tête : photo principale si le Gérant en a mis une ── */}
      <header className="relative isolate overflow-clip">
        {principale && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- adresse signée du dépôt privé, valable une heure */}
            <img src={principale.url} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(13,20,17,0.55)_0%,rgba(13,20,17,0.92)_100%)]" />
          </>
        )}
        <div className={`mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 ${principale ? "pt-40 pb-10 sm:pt-56" : "pt-12 pb-8"}`}>
          <p className="flex items-center gap-3 font-display text-base font-semibold tracking-tight">
            <Image src="/brand/cle-ft-clair.svg" alt="" width={32} height={35} className="h-9 w-auto" unoptimized />
            Conciergerie F&amp;T
          </p>
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Votre livret d&apos;accueil</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">{logement.nom}</h1>
          </div>
          <ul className="flex flex-col gap-2 text-fg/85">
            <li className="flex items-start gap-2">
              <MapPin aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
              {logement.adresse}
            </li>
            {heures.length > 0 && (
              <li className="flex items-start gap-2">
                <Clock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
                {heures.join(" · ")}
              </li>
            )}
          </ul>
        </div>
      </header>

      <div className="theme-cuivre-clair flex-1">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 py-10">
          {autres.length > 0 && (
            <ul className="grid grid-cols-3 gap-2" aria-label="Photos du logement">
              {autres.slice(0, 6).map((photo, i) => (
                <li key={photo.id} className="aspect-square overflow-hidden rounded-xl border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- adresse signée du dépôt privé, valable une heure */}
                  <img src={photo.url} alt={photo.legende ?? `Photo ${i + 2} du logement`} loading="lazy" className="h-full w-full object-cover" />
                </li>
              ))}
            </ul>
          )}

          {sections.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-fg-muted">
              Les informations de ce logement ne sont pas encore prêtes. Contactez votre concierge.
            </p>
          ) : (
            sections.map((s) => (
              <section key={s.cle} aria-labelledby={`section-${s.cle}`} className="rounded-2xl border border-border bg-surface p-6 shadow-[0_20px_40px_-30px_rgb(16_22_19/0.35)]">
                <h2 id={`section-${s.cle}`} className="font-display text-xl font-semibold tracking-tight">
                  {s.libelle}
                </h2>
                {/* Texte saisi par le Gérant, codes masqués : affiché tel quel, sans mise en forme interprétée. */}
                <p className="mt-3 leading-relaxed whitespace-pre-wrap text-fg">{s.contenu}</p>
              </section>
            ))
          )}

          <p className="pt-2 text-center text-xs leading-relaxed text-fg-muted">
            Les codes d&apos;accès ne figurent jamais ici : ils vous sont transmis directement par la conciergerie.
          </p>
        </div>
      </div>
    </main>
  );
}
