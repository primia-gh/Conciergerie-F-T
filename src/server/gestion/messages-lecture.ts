import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { ajouterJours, aujourdhuiParis } from "@/lib/calendrier";
import { JOURS_DE_RAPPEL, cleEnvoi, maintenantParis, messagesDus, momentLisible, remplirModele, type ModelePourEnvoi } from "@/lib/messages";

export type MessagePret = {
  sejourId: string;
  modeleId: string;
  modele: string;
  moment: string;
  logement: string;
  voyageur: string | null;
  dateArrivee: string;
  dateDepart: string;
  /** Le message rempli pour ce séjour, prêt à copier. */
  texte: string;
  /** Champs restés vides faute d'information (prénom non saisi…). */
  manquants: string[];
  envoye: boolean;
};

type ModeleRow = { id: string; nom: string; contenu: string; declencheur: string; decalage_jours: number; heure: number; actif: boolean };
type SejourRow = {
  id: string;
  logement_id: string;
  type: string;
  statut: string;
  date_arrivee: string;
  date_depart: string;
  nom_voyageur: string | null;
  nombre_personnes: number | null;
  personnes_annoncees: number | null;
  jeton_sejour: string;
  created_at: string;
};
type LogementRow = { id: string; nom: string; adresse: string; heure_arrivee: string | null; heure_depart: string | null };

/**
 * Messages prêts à copier. Sans `sejourId` : ceux qui sont dus maintenant, tous
 * séjours confondus (écran « Aujourd'hui »). Avec `sejourId` : tous les modèles
 * actifs remplis pour ce séjour, envoyés ou non (détail d'un séjour).
 *
 * Lecture avec les droits du Gérant (règles d'accès) : appelée seulement depuis
 * ses écrans. Rien n'est envoyé d'ici.
 */
export async function lireMessagesPrets(supabase: SupabaseClient, options: { sejourId?: string } = {}): Promise<MessagePret[]> {
  const { data: lignes } = await supabase
    .from("modele_message")
    .select("id, nom, contenu, declencheur, decalage_jours, heure, actif")
    .eq("actif", true)
    .order("ordre")
    .returns<ModeleRow[]>();
  const modeles: ModelePourEnvoi[] = (lignes ?? [])
    .filter((m) => m.contenu.trim())
    .map((m) => ({ id: m.id, nom: m.nom, contenu: m.contenu, declencheur: m.declencheur, decalageJours: m.decalage_jours, heure: m.heure, actif: m.actif }));
  if (modeles.length === 0) return [];

  const aujourdhui = aujourdhuiParis();
  let requete = supabase
    .from("reservation")
    .select("id, logement_id, type, statut, date_arrivee, date_depart, nom_voyageur, nombre_personnes, personnes_annoncees, jeton_sejour, created_at")
    .eq("type", "reservation")
    .neq("statut", "annulee")
    .not("date_arrivee", "is", null)
    .not("date_depart", "is", null);
  requete = options.sejourId
    ? requete.eq("id", options.sejourId)
    : // Fenêtre utile : du dernier départ encore rappelable à l'arrivée la plus lointaine qu'un modèle peut viser (60 jours).
      requete.gte("date_depart", ajouterJours(aujourdhui, -JOURS_DE_RAPPEL - 60)).lte("date_arrivee", ajouterJours(aujourdhui, 60 + JOURS_DE_RAPPEL)).limit(1000);
  const { data: sejours } = await requete.returns<SejourRow[]>();
  if (!sejours || sejours.length === 0) return [];

  const ids = sejours.map((s) => s.id);
  const [{ data: logements }, { data: envois }] = await Promise.all([
    supabase
      .from("logement")
      .select("id, nom, adresse, heure_arrivee, heure_depart")
      .in("id", [...new Set(sejours.map((s) => s.logement_id))])
      .returns<LogementRow[]>(),
    options.sejourId
      ? supabase.from("message_envoye").select("reservation_id, modele_id").eq("reservation_id", options.sejourId).returns<{ reservation_id: string; modele_id: string }[]>()
      : supabase.from("message_envoye").select("reservation_id, modele_id").gte("envoye_le", new Date(Date.now() - 200 * 86_400_000).toISOString()).limit(5000).returns<{ reservation_id: string; modele_id: string }[]>(),
  ]);
  const logement = new Map((logements ?? []).map((l) => [l.id, l]));
  const envoyes = new Set((envois ?? []).filter((e) => ids.includes(e.reservation_id)).map((e) => cleEnvoi(e.reservation_id, e.modele_id)));
  const parId = new Map(sejours.map((s) => [s.id, s]));
  const parModele = new Map(modeles.map((m) => [m.id, m]));

  const paires = options.sejourId
    ? modeles.map((m) => ({ sejourId: options.sejourId as string, modeleId: m.id }))
    : messagesDus(
        modeles,
        sejours.map((s) => ({ id: s.id, type: s.type, statut: s.statut, dateArrivee: s.date_arrivee, dateDepart: s.date_depart, enregistreLe: aujourdhuiParis(new Date(s.created_at)) })),
        envoyes,
        maintenantParis(),
      );

  const site = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  return paires.flatMap(({ sejourId, modeleId }) => {
    const s = parId.get(sejourId);
    const m = parModele.get(modeleId);
    const l = s ? logement.get(s.logement_id) : undefined;
    if (!s || !m || !l) return [];
    const { texte, manquants } = remplirModele(m.contenu, {
      nomVoyageur: s.nom_voyageur,
      nomLogement: l.nom,
      adresseLogement: l.adresse,
      dateArrivee: s.date_arrivee,
      dateDepart: s.date_depart,
      heureArrivee: l.heure_arrivee,
      heureDepart: l.heure_depart,
      // Le nombre saisi par le Gérant prime ; à défaut, celui annoncé par le voyageur sur sa page de séjour.
      nombrePersonnes: s.nombre_personnes ?? s.personnes_annoncees,
      lienSejour: `${site}/sejour/${s.jeton_sejour}`,
    });
    return [
      {
        sejourId,
        modeleId,
        modele: m.nom,
        moment: momentLisible(m),
        logement: l.nom,
        voyageur: s.nom_voyageur,
        dateArrivee: s.date_arrivee,
        dateDepart: s.date_depart,
        texte,
        manquants,
        envoye: envoyes.has(cleEnvoi(sejourId, modeleId)),
      },
    ];
  });
}
