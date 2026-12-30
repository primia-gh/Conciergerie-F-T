import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Hourglass, Lock, MapPin } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/service";
import { SECTIONS_LOGEMENT, dernieresVersions, masquerCodes } from "@/lib/agent/fiches-modele";
import { aujourdhuiParis, nombreDeNuits } from "@/lib/calendrier";
import { dateLongue } from "@/lib/dates";
import { JETON } from "@/lib/menages";
import { etatPageSejour, infosVisibles } from "@/lib/sejour";
import { lirePhotos } from "@/server/gestion/photos";
import { FormulaireArrivee } from "./formulaire-arrivee";

type Logement = { id: string; nom: string; adresse: string; statut: string; capacite: number | null; heure_arrivee: string | null; heure_depart: string | null; caution: string | null };
type SejourRow = {
  id: string;
  date_arrivee: string;
  date_depart: string;
  caution_statut: string | null;
  arrivee_prevue: string | null;
  personnes_annoncees: number | null;
  message_voyageur: string | null;
  logement: Logement | Logement[] | null;
};
type FicheRow = { section: string; contenu: string; version: number };

/**
 * Page de séjour du voyageur. Publique, sans connexion : un lien propre à SA
 * réservation, accessible par une clé aléatoire et renouvelable, jamais listée
 * ni indexée.
 *
 * Elle s'ouvre trois jours avant l'arrivée et se ferme le lendemain du départ.
 * Avant l'ouverture, elle ne montre que le nom du logement et les dates ;
 * l'adresse, le livret et les photos n'apparaissent qu'ensuite, et seulement
 * une fois la caution notée reçue quand le logement en prévoit une
 * (`src/lib/sejour.ts`). Les codes d'accès n'y figurent jamais : ils sont
 * masqués dans les fiches, comme sur le livret.
 *
 * Utilise la clé de service parce qu'un voyageur n'a pas de session : la clé du
 * lien et ces règles tiennent lieu de contrôle d'accès. Le nom du voyageur, le
 * montant et les notes du Gérant ne sont jamais lus ici.
 */
async function lireSejour(jeton: string) {
  if (!JETON.test(jeton)) return null;
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("reservation")
    .select(
      "id, date_arrivee, date_depart, caution_statut, arrivee_prevue, personnes_annoncees, message_voyageur, logement:logement_id(id, nom, adresse, statut, capacite, heure_arrivee, heure_depart, caution)",
    )
    .eq("jeton_sejour", jeton)
    .eq("type", "reservation")
    .neq("statut", "annulee")
    .maybeSingle<SejourRow>();
  const logement = data ? (Array.isArray(data.logement) ? data.logement[0] : data.logement) : null;
  if (!data || !logement || !data.date_arrivee || !data.date_depart) return null;
  return { sejour: data, logement };
}

export async function generateMetadata({ params }: PageProps<"/sejour/[jeton]">): Promise<Metadata> {
  const { jeton } = await params;
  const trouve = await lireSejour(jeton);
  return { title: { absolute: trouve ? `Votre séjour — ${trouve.logement.nom}` : "Séjour indisponible" }, robots: { index: false, follow: false } };
}

const heureLisible = (h: string) => h.slice(0, 5).replace(":", " h ");
const carte = "rounded-2xl border border-border bg-surface p-6 shadow-[0_20px_40px_-30px_rgb(16_22_19/0.35)]";

export default async function PageSejour({ params }: PageProps<"/sejour/[jeton]">) {
  const { jeton } = await params;
  const trouve = await lireSejour(jeton);
  if (!trouve) notFound();
  const { sejour, logement } = trouve;

  const { etat, ouvreLe, joursAvantOuverture } = etatPageSejour(aujourdhuiParis(), sejour.date_arrivee, sejour.date_depart);
  const caution = logement.caution === null ? null : Number(logement.caution);
  const visibles = infosVisibles(etat, caution, sejour.caution_statut);
  const attenteCaution = etat === "ouverte" && !visibles;

  // Le livret et les photos ne sont lus que si la page a le droit de les montrer.
  let sections: { cle: string; libelle: string; contenu: string }[] = [];
  let photos: { id: string; url: string; legende: string | null }[] = [];
  if (visibles) {
    const supabase = createServiceClient();
    const [{ data: fiches }, parLogement] = await Promise.all([
      supabase.from("fiche_connaissance").select("section, contenu, version").eq("logement_id", logement.id).returns<FicheRow[]>(),
      lirePhotos("logement", [logement.id]),
    ]);
    const parSection = new Map(dernieresVersions(fiches ?? []).map((f) => [f.section, f.contenu]));
    sections = SECTIONS_LOGEMENT.flatMap((s) => {
      const brut = parSection.get(s.cle);
      return brut && brut.trim() ? [{ cle: s.cle, libelle: s.libelle, contenu: masquerCodes(brut).contenu }] : [];
    });
    photos = parLogement.get(logement.id) ?? [];
  }
  const [principale, ...autres] = photos;
  const nuits = nombreDeNuits(sejour.date_arrivee, sejour.date_depart);

  return (
    <main id="contenu" className="flex flex-1 flex-col">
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
            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Votre séjour</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">{logement.nom}</h1>
          </div>
          <ul className="flex flex-col gap-2 text-fg/85">
            <li className="flex items-start gap-2">
              <CalendarDays aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
              Du {dateLongue(sejour.date_arrivee)} au {dateLongue(sejour.date_depart)} · {nuits} nuit{nuits > 1 ? "s" : ""}
            </li>
            {visibles && (
              <li className="flex items-start gap-2">
                <MapPin aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
                {logement.adresse}
              </li>
            )}
            {(logement.heure_arrivee || logement.heure_depart) && etat !== "fermee" && (
              <li className="flex items-start gap-2">
                <Clock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
                {[logement.heure_arrivee && `Arrivée à partir de ${heureLisible(logement.heure_arrivee)}`, logement.heure_depart && `Départ avant ${heureLisible(logement.heure_depart)}`]
                  .filter(Boolean)
                  .join(" · ")}
              </li>
            )}
          </ul>
        </div>
      </header>

      <div className="theme-cuivre-clair flex-1">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 py-10">
          {etat === "fermee" && (
            <section className={carte}>
              <h2 className="font-display text-xl font-semibold tracking-tight">Ce séjour est terminé</h2>
              <p className="mt-3 leading-relaxed text-fg-muted">Merci de votre visite. Les informations pratiques ne sont plus affichées après le départ.</p>
            </section>
          )}

          {etat === "avant" && (
            <section className={carte} aria-labelledby="titre-ouverture">
              <h2 id="titre-ouverture" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                <Hourglass aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
                {joursAvantOuverture === 1 ? "Ouverture demain" : `Ouverture dans ${joursAvantOuverture} jours`}
              </h2>
              <p className="mt-3 leading-relaxed text-fg-muted">
                L&apos;adresse et le livret d&apos;accueil s&apos;afficheront ici à partir du {dateLongue(ouvreLe)}, trois jours avant votre arrivée. Vous pouvez déjà nous
                indiquer votre heure d&apos;arrivée ci-dessous.
              </p>
            </section>
          )}

          {attenteCaution && (
            <section className={carte} aria-labelledby="titre-caution">
              <h2 id="titre-caution" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
                <Lock aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
                En attente de la caution
              </h2>
              <p className="mt-3 leading-relaxed text-fg-muted">
                L&apos;adresse et le livret d&apos;accueil s&apos;afficheront ici dès que la conciergerie aura enregistré votre caution. Si vous l&apos;avez déjà réglée, elle sera
                notée sous peu.
              </p>
            </section>
          )}

          {etat !== "fermee" && (
            <section className={carte} aria-labelledby="titre-arrivee">
              <h2 id="titre-arrivee" className="font-display text-xl font-semibold tracking-tight">
                Votre arrivée
              </h2>
              <p className="mt-2 mb-5 text-sm leading-relaxed text-fg-muted">Ces informations nous aident à préparer le logement. Vous pouvez les modifier à tout moment.</p>
              <FormulaireArrivee
                jeton={jeton}
                arriveePrevue={sejour.arrivee_prevue}
                personnes={sejour.personnes_annoncees}
                message={sejour.message_voyageur}
                capacite={logement.capacite}
              />
            </section>
          )}

          {visibles && autres.length > 0 && (
            <ul className="grid grid-cols-3 gap-2" aria-label="Photos du logement">
              {autres.slice(0, 6).map((photo, i) => (
                <li key={photo.id} className="aspect-square overflow-hidden rounded-xl border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- adresse signée du dépôt privé, valable une heure */}
                  <img src={photo.url} alt={photo.legende ?? `Photo ${i + 2} du logement`} loading="lazy" className="h-full w-full object-cover" />
                </li>
              ))}
            </ul>
          )}

          {visibles &&
            sections.map((s) => (
              <section key={s.cle} aria-labelledby={`section-${s.cle}`} className={carte}>
                <h2 id={`section-${s.cle}`} className="font-display text-xl font-semibold tracking-tight">
                  {s.libelle}
                </h2>
                {/* Texte saisi par le Gérant, codes masqués : affiché tel quel, sans mise en forme interprétée. */}
                <p className="mt-3 leading-relaxed whitespace-pre-wrap text-fg">{s.contenu}</p>
              </section>
            ))}

          {etat !== "fermee" && (
            <p className="pt-2 text-center text-xs leading-relaxed text-fg-muted">
              Les codes d&apos;accès ne figurent jamais ici : ils vous sont transmis directement par la conciergerie.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
