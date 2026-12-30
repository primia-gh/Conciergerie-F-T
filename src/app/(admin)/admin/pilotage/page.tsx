import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ajouterJours, aujourdhuiParis, decalerMois, joursDuMois, moisAffiche } from "@/lib/calendrier";
import { chiffresDuMois, commissionDuMois, douzeMois, moyenne, type SejourPilotage } from "@/lib/pilotage";
import { VuePilotage } from "./vue-pilotage";

export const metadata: Metadata = { title: "Pilotage" };

type LigneLogement = { id: string; nom: string; proprietaire: { taux_commission: string | null } | { taux_commission: string | null }[] | null };

export default async function PilotagePage({ searchParams }: PageProps<"/admin/pilotage">) {
  const params = await searchParams;
  const aujourdhui = aujourdhuiParis();
  const mois = moisAffiche(typeof params.mois === "string" ? params.mois : undefined, aujourdhui);
  const jours = joursDuMois(mois);
  const debutMois = jours[0];
  const finMois = ajouterJours(jours[jours.length - 1], 1);
  const debutAnnee = `${decalerMois(mois, -11)}-01`;

  const supabase = await createClient();
  const [{ data: logements }, { data: reservations }, { data: menages }, { data: incidents }, { data: avis }, { data: prestataires }, { data: notes }] = await Promise.all([
    supabase.from("logement").select("id, nom, proprietaire:proprietaire_id(taux_commission)").order("nom").returns<LigneLogement[]>(),
    supabase
      .from("reservation")
      .select("logement_id, canal, type, statut, date_arrivee, date_depart, montant")
      .neq("statut", "annulee")
      .not("date_arrivee", "is", null)
      .not("date_depart", "is", null)
      .gt("date_depart", debutAnnee)
      .lt("date_arrivee", finMois)
      .returns<{ logement_id: string; canal: string | null; type: string; statut: string; date_arrivee: string; date_depart: string; montant: string | null }[]>(),
    supabase.from("menage").select("montant").eq("statut", "termine").gte("date", debutMois).lt("date", finMois).returns<{ montant: string | null }[]>(),
    supabase.from("incident").select("cout_reel").gte("created_at", debutMois).lt("created_at", finMois).returns<{ cout_reel: string | null }[]>(),
    supabase
      .from("avis")
      .select("id, logement_id, source, note, note_proprete, commentaire, date_avis")
      .order("date_avis", { ascending: false })
      .limit(300)
      .returns<{ id: string; logement_id: string; source: string; note: string; note_proprete: string | null; commentaire: string | null; date_avis: string }[]>(),
    supabase.from("prestataire").select("id, nom").order("nom").returns<{ id: string; nom: string }[]>(),
    supabase.from("menage").select("prestataire_id, note_qualite").not("note_qualite", "is", null).not("prestataire_id", "is", null).limit(2000).returns<{ prestataire_id: string; note_qualite: number }[]>(),
  ]);

  const liste = logements ?? [];
  const ids = liste.map((l) => l.id);
  const sejours: SejourPilotage[] = (reservations ?? []).map((r) => ({
    logementId: r.logement_id,
    canal: r.canal,
    type: r.type,
    statut: r.statut,
    dateArrivee: r.date_arrivee,
    dateDepart: r.date_depart,
    montant: r.montant === null ? null : Number(r.montant),
  }));
  const chiffres = chiffresDuMois(sejours, ids, mois);
  const taux = Object.fromEntries(
    liste.map((l) => {
      const p = Array.isArray(l.proprietaire) ? l.proprietaire[0] : l.proprietaire;
      return [l.id, p?.taux_commission ? Number(p.taux_commission) : null];
    }),
  );
  const somme = (lignes: (string | null)[]) => Math.round(lignes.reduce((total, v) => total + (v === null ? 0 : Number(v)), 0) * 100) / 100;
  const tousLesAvis = (avis ?? []).map((a) => ({
    id: a.id,
    logementId: a.logement_id,
    source: a.source,
    note: Number(a.note),
    noteProprete: a.note_proprete === null ? null : Number(a.note_proprete),
    commentaire: a.commentaire,
    dateAvis: a.date_avis,
  }));

  return (
    <VuePilotage
      mois={mois}
      moisCourant={aujourdhui.slice(0, 7)}
      aujourdhui={aujourdhui}
      logements={liste.map((l) => ({ id: l.id, nom: l.nom }))}
      chiffres={chiffres}
      annee={douzeMois(sejours, ids, mois)}
      commission={commissionDuMois(chiffres, taux)}
      aucunTaux={Object.values(taux).every((t) => t === null)}
      coutMenages={somme((menages ?? []).map((m) => m.montant))}
      coutIncidents={somme((incidents ?? []).map((i) => i.cout_reel))}
      avis={tousLesAvis}
      notesPrestataires={(prestataires ?? [])
        .map((p) => {
          const siennes = (notes ?? []).filter((n) => n.prestataire_id === p.id).map((n) => n.note_qualite);
          return { nom: p.nom, moyenne: moyenne(siennes), nombre: siennes.length };
        })
        .filter((p) => p.nombre > 0)}
    />
  );
}
