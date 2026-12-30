"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { dateCourte } from "@/lib/dates";
import {
  FORMATS_DATE,
  LIBELLE_FORMAT,
  LIBELLE_ROLE,
  ROLES,
  annoncesDuReleve,
  devinerColonnes,
  devinerFormatDate,
  lireCsv,
  rapprocher,
  relierAnnonces,
  type Colonnes,
  type FormatDate,
  type LigneRapprochee,
  type Releve,
  type SejourConnu,
} from "@/lib/import-releve";
import { appliquerImport } from "@/server/gestion/import-releve";

const TAILLE_MAX = 2_000_000;
const LIBELLE_STATUT: Record<LigneRapprochee["statut"], string> = {
  a_completer: "À compléter",
  deja_a_jour: "Déjà à jour",
  introuvable: "Séjour introuvable",
  illisible: "Ligne illisible",
  sans_logement: "Logement à relier",
  ambigu: "À faire à la main",
};
const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

/**
 * Import d'un relevé, en trois temps : déposer le fichier (lu ici, dans le
 * navigateur, jamais envoyé tel quel), vérifier les colonnes proposées, puis
 * valider l'aperçu. Seul ce que l'aperçu montre est enregistré.
 */
export function ImportReleve({ logements, sejours }: { logements: { id: string; nom: string }[]; sejours: SejourConnu[] }) {
  const [releve, setReleve] = useState<Releve | null>(null);
  const [nomFichier, setNomFichier] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [colonnes, setColonnes] = useState<Colonnes | null>(null);
  const [format, setFormat] = useState<FormatDate>("jma");
  const [formatDevine, setFormatDevine] = useState(true);
  // « colonne » : le logement de chaque ligne est lu dans la colonne « annonce ».
  const [logement, setLogement] = useState<string>("colonne");
  const [liens, setLiens] = useState<Record<string, string>>({});
  const [remplacer, setRemplacer] = useState(false);
  const [resultat, setResultat] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  async function choisir(fichier: File | undefined) {
    setResultat(null);
    setErreur(null);
    setReleve(null);
    if (!fichier) return;
    if (fichier.size > TAILLE_MAX) return setErreur("Fichier trop volumineux (2 Mo au plus) : découpez-le par période.");
    if (/\.(xlsx?|ods|numbers|pdf)$/i.test(fichier.name)) return setErreur("Ce format n'est pas lu ici. Ouvrez le fichier dans votre tableur et enregistrez-le au format CSV.");
    const lu = lireCsv(await fichier.text());
    if ("erreur" in lu) return setErreur(lu.erreur);
    const devinees = devinerColonnes(lu.entetes);
    const devine = devinees.arrivee >= 0 ? devinerFormatDate(lu.lignes.flatMap((l) => [l[devinees.arrivee], devinees.depart >= 0 ? l[devinees.depart] : ""])) : null;
    setReleve(lu);
    setNomFichier(fichier.name);
    setColonnes(devinees);
    setFormat(devine === "amj" || devine === "jma" || devine === "mja" ? devine : "jma");
    setFormatDevine(devine === "amj" || devine === "jma" || devine === "mja");
    setLogement(devinees.annonce >= 0 ? "colonne" : logements.length === 1 ? logements[0].id : "");
    setLiens(relierAnnonces(annoncesDuReleve(lu, devinees.annonce), logements));
    setRemplacer(false);
  }

  const annonces = useMemo(() => (releve && colonnes ? annoncesDuReleve(releve, colonnes.annonce) : []), [releve, colonnes]);
  const lignes = useMemo(
    () =>
      releve && colonnes
        ? rapprocher(releve, sejours, { colonnes, format, logementId: logement === "colonne" || logement === "" ? null : logement, logementParAnnonce: logement === "colonne" ? liens : {}, remplacerLesMontants: remplacer })
        : [],
    [releve, colonnes, sejours, format, logement, liens, remplacer],
  );
  const aCompleter = lignes.filter((l) => l.statut === "a_completer" && l.sejourId);
  const compte = (statut: LigneRapprochee["statut"]) => lignes.filter((l) => l.statut === statut).length;
  const montantsDifferents = lignes.filter((l) => l.remplaceMontant).length;

  function valider() {
    demarrer(async () => {
      const r = await appliquerImport(aCompleter.map((l) => ({ sejourId: l.sejourId as string, nomVoyageur: l.nomVoyageur, nombrePersonnes: l.nombrePersonnes, montant: l.montant })));
      if (r.error) return setErreur(r.error);
      setResultat(`${r.completes} séjour${(r.completes ?? 0) > 1 ? "s" : ""} complété${(r.completes ?? 0) > 1 ? "s" : ""}.${r.echecs ? ` ${r.echecs} n'ont pas pu l'être : réessayez.` : ""}`);
      setReleve(null);
    });
  }

  return (
    <div className="mt-10 flex flex-col gap-8">
      <section aria-labelledby="titre-fichier" className="rounded-lg border border-border bg-surface p-6">
        <h2 id="titre-fichier" className="font-display text-xl font-semibold tracking-tight">
          1. Le fichier
        </h2>
        <p className="mt-2 mb-4 text-sm text-fg-muted">Un fichier CSV, avec une ligne de titres puis une ligne par réservation. Il est lu sur votre appareil.</p>
        <Label htmlFor="fichier-releve">Fichier des réservations</Label>
        <input
          id="fichier-releve"
          type="file"
          accept=".csv,text/csv,text/plain"
          disabled={enCours}
          onChange={(e) => {
            const fichier = e.target.files?.[0];
            // Le champ est vidé aussitôt : sans cela, redéposer le même fichier ne déclenche rien.
            e.target.value = "";
            void choisir(fichier);
          }}
          className="mt-1.5 block w-full text-sm text-fg file:mr-4 file:h-11 file:cursor-pointer file:rounded-md file:border file:border-border file:bg-bg-subtle file:px-4 file:text-sm file:font-medium file:text-fg"
        />
        {erreur && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {erreur}
          </p>
        )}
        {resultat && (
          <p role="status" className="mt-3 text-sm text-success">
            {resultat}
          </p>
        )}
      </section>

      {releve && colonnes && (
        <>
          <section aria-labelledby="titre-colonnes" className="rounded-lg border border-border bg-surface p-6">
            <h2 id="titre-colonnes" className="font-display text-xl font-semibold tracking-tight">
              2. Les colonnes
            </h2>
            <p className="mt-2 mb-5 text-sm text-fg-muted">
              {nomFichier} : {releve.lignes.length} ligne{releve.lignes.length > 1 ? "s" : ""}. Voici ce que le site a compris des titres. Corrigez si une colonne est mal choisie.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ROLES.map((role) => (
                <div key={role} className="flex flex-col gap-1.5">
                  <Label htmlFor={`colonne-${role}`}>{LIBELLE_ROLE[role]}</Label>
                  <NativeSelect id={`colonne-${role}`} value={colonnes[role]} disabled={enCours} onChange={(e) => setColonnes({ ...colonnes, [role]: Number(e.target.value) })}>
                    <option value={-1}>Absente du fichier</option>
                    {releve.entetes.map((titre, i) => (
                      <option key={i} value={i}>
                        {titre || `Colonne ${i + 1}`}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              ))}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="format-date">Écriture des dates</Label>
                <NativeSelect id="format-date" value={format} disabled={enCours} onChange={(e) => { setFormat(e.target.value as FormatDate); setFormatDevine(true); }}>
                  {FORMATS_DATE.map((f) => (
                    <option key={f} value={f}>
                      {LIBELLE_FORMAT[f]}
                    </option>
                  ))}
                </NativeSelect>
                {!formatDevine && <p className="text-xs text-warning">Le fichier ne permet pas de savoir si le jour ou le mois vient en premier : vérifiez ce choix.</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="logement-releve">Logement</Label>
                <NativeSelect id="logement-releve" value={logement} disabled={enCours} onChange={(e) => setLogement(e.target.value)}>
                  <option value="" disabled>
                    Choisir…
                  </option>
                  {colonnes.annonce >= 0 && <option value="colonne">D&apos;après la colonne « {releve.entetes[colonnes.annonce]} »</option>}
                  {logements.map((l) => (
                    <option key={l.id} value={l.id}>
                      Tout le fichier : {l.nom}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            {logement === "colonne" && annonces.length > 0 && (
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="text-sm font-medium text-fg">À quel logement correspond chaque annonce ?</h3>
                <ul className="mt-3 flex flex-col gap-3">
                  {annonces.slice(0, 60).map((a) => (
                    <li key={a} className="grid items-center gap-2 sm:grid-cols-2">
                      <span className="min-w-0 text-sm break-words text-fg">{a}</span>
                      <NativeSelect aria-label={`Logement de l'annonce ${a}`} value={liens[a] ?? ""} disabled={enCours} onChange={(e) => setLiens({ ...liens, [a]: e.target.value })}>
                        <option value="">Ne pas importer</option>
                        {logements.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.nom}
                          </option>
                        ))}
                      </NativeSelect>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <label className="mt-6 flex min-h-11 items-center gap-3 text-sm text-fg">
              <input type="checkbox" checked={remplacer} disabled={enCours} onChange={(e) => setRemplacer(e.target.checked)} className="h-5 w-5 accent-[var(--color-accent)]" />
              Remplacer un montant déjà saisi quand le fichier en donne un autre
              {montantsDifferents > 0 && <span className="text-fg-muted">({montantsDifferents} séjour{montantsDifferents > 1 ? "s" : ""} concerné{montantsDifferents > 1 ? "s" : ""})</span>}
            </label>
          </section>

          <section aria-labelledby="titre-apercu" className="rounded-lg border border-border bg-surface p-6">
            <h2 id="titre-apercu" className="font-display text-xl font-semibold tracking-tight">
              3. L&apos;aperçu
            </h2>
            <p className="mt-2 text-sm text-fg-muted">
              {(["a_completer", "deja_a_jour", "introuvable", "sans_logement", "ambigu", "illisible"] as const)
                .filter((s) => compte(s) > 0)
                .map((s) => `${compte(s)} ${LIBELLE_STATUT[s].toLowerCase()}`)
                .join(" · ") || "Aucune ligne."}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <caption className="sr-only">Aperçu de l&apos;import, ligne par ligne</caption>
                <thead className="text-xs text-fg-muted">
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2 pr-3 font-medium">Ligne</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Séjour</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Résultat</th>
                    <th scope="col" className="py-2 font-medium">Ce qui sera écrit</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.slice(0, 200).map((l) => (
                    <tr key={l.numero} className="border-b border-border/60 align-top">
                      <td className="py-2 pr-3 text-fg-muted tabular-nums">{l.numero}</td>
                      <td className="py-2 pr-3 whitespace-nowrap text-fg">{l.dateArrivee && l.dateDepart ? `${dateCourte(l.dateArrivee)} → ${dateCourte(l.dateDepart)}` : "—"}</td>
                      <td className={`py-2 pr-3 ${l.statut === "a_completer" ? "text-fg" : "text-fg-muted"}`}>
                        {LIBELLE_STATUT[l.statut]}
                        {l.statut !== "a_completer" && <span className="block text-xs">{l.detail}</span>}
                      </td>
                      <td className="py-2 text-fg">
                        {[l.nomVoyageur, l.nombrePersonnes !== undefined ? `${l.nombrePersonnes} pers.` : null, l.montant !== undefined ? euros(l.montant) : null].filter(Boolean).join(" · ") || "—"}
                        {l.remplaceMontant && (
                          <span className="block text-xs text-warning">
                            Montant déjà saisi : {euros(l.remplaceMontant.ancien)} ; fichier : {euros(l.remplaceMontant.nouveau)} ({l.montant !== undefined ? "sera remplacé" : "gardé"})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {lignes.length > 200 && <p className="mt-3 text-xs text-fg-muted">Les 200 premières lignes sont affichées ; les {lignes.length} sont prises en compte.</p>}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button type="button" disabled={enCours || aCompleter.length === 0} onClick={valider}>
                {enCours ? "Enregistrement…" : aCompleter.length === 0 ? "Rien à compléter" : `Compléter ${aCompleter.length} séjour${aCompleter.length > 1 ? "s" : ""}`}
              </Button>
              <p className="text-xs text-fg-muted">Seuls les séjours « à compléter » sont modifiés. Un nom ou un montant déjà saisi n&apos;est jamais effacé.</p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
