"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertRole } from "@/server/auth/guards";
import { ecrireAuJournal } from "@/lib/agent/journal";
import { aujourdhuiParis, joursDuMois, libelleMois } from "@/lib/calendrier";
import { estTypeDocument, mentionsManquantes, TYPES_DOCUMENT, type ContenuDocument, type TypeDocument } from "@/lib/facturation";
import { facturationDuMois } from "./facturation-donnees";

export type EtatFormulaire = { error: string | null; success?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOIS = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAGE = "/admin/facturation";

const texte = (donnees: FormData, nom: string, max: number) => String(donnees.get(nom) ?? "").trim().slice(0, max);

/** Mentions de l'émetteur, régime de TVA et options de refacturation. */
export async function enregistrerReglages(_avant: EtatFormulaire, donnees: FormData): Promise<EtatFormulaire> {
  await assertRole("admin");

  const regime = donnees.get("regimeTva");
  const taux = Number.parseFloat(texte(donnees, "tauxTva", 6).replace(",", ".") || "20");
  const siret = texte(donnees, "siret", 20).replace(/\s/g, "");
  if (regime !== "" && regime !== "franchise" && regime !== "assujetti") return { error: "Choisissez un régime de TVA." };
  if (!(Number.isFinite(taux) && taux >= 0 && taux <= 100)) return { error: "Le taux de TVA est un nombre entre 0 et 100." };
  if (siret && !/^\d{14}$/.test(siret)) return { error: "Le numéro SIRET compte 14 chiffres." };

  const supabase = await createClient();
  const { error } = await supabase.from("parametre_facturation").upsert({
    id: 1,
    raison_sociale: texte(donnees, "raisonSociale", 160) || null,
    adresse: texte(donnees, "adresse", 300) || null,
    siret: siret || null,
    email: texte(donnees, "email", 160) || null,
    telephone: texte(donnees, "telephone", 30) || null,
    regime_tva: regime || null,
    taux_tva: taux.toFixed(2),
    refacturer_menages: donnees.get("refacturerMenages") === "on",
    refacturer_incidents: donnees.get("refacturerIncidents") === "on",
    conditions_paiement: texte(donnees, "conditionsPaiement", 1000) || null,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: "L'enregistrement a échoué. Réessayez." };

  await ecrireAuJournal({ activite: "ft", type: "reglages_facturation", decision: "Réglages de facturation modifiés", auteur: "gerant" });
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/reglages`);
  return { error: null, success: "Réglages enregistrés." };
}

/** Taux de commission d'un propriétaire, en pourcentage (vide = non renseigné). */
export async function definirTauxCommission(proprietaireId: string, donnees: FormData): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(proprietaireId)) return;
  const saisi = texte(donnees, "tauxCommission", 6).replace(",", ".");
  const taux = saisi === "" ? null : Number.parseFloat(saisi);
  if (taux !== null && !(Number.isFinite(taux) && taux >= 0 && taux <= 100)) return;

  const supabase = await createClient();
  await supabase.from("proprietaire").update({ taux_commission: taux === null ? null : taux.toFixed(2), updated_at: new Date().toISOString() }).eq("id", proprietaireId);
  await ecrireAuJournal({ activite: "ft", type: "taux_commission", entiteType: "proprietaire", entiteId: proprietaireId, decision: taux === null ? "Taux de commission retiré" : `Taux de commission fixé à ${taux} %`, auteur: "gerant" });
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/reglages`);
  revalidatePath("/admin/pilotage");
}

/**
 * Émet un document pour un tiers et un mois : le recalcule, vérifie qu'il est
 * émissible, lui attribue le numéro suivant et en fige le contenu. Une fois
 * émis, il ne se modifie plus (la base l'interdit).
 */
export async function emettreDocument(type: TypeDocument, tiersId: string, mois: string): Promise<EtatFormulaire> {
  await assertRole("admin");
  if (!estTypeDocument(type) || !UUID.test(tiersId) || !MOIS.test(mois)) return { error: "Demande invalide." };
  // On ne facture pas un mois qui n'est pas terminé : ses séjours et ses missions peuvent encore changer.
  const dernierJour = joursDuMois(mois).at(-1) as string;
  if (dernierJour >= aujourdhuiParis()) return { error: "Ce mois n'est pas terminé : ses chiffres peuvent encore changer." };

  const supabase = await createClient();
  const donnees = await facturationDuMois(supabase, mois);
  const { emetteur } = donnees;
  const periode = libelleMois(mois);
  let contenu: ContenuDocument;
  let total: number;
  let tiers: { proprietaire_id: string | null; prestataire_id: string | null };

  if (type === "releve_prestataire") {
    const p = donnees.prestataires.find((x) => x.id === tiersId);
    if (!p) return { error: "Aucune mission terminée pour ce prestataire ce mois-ci." };
    if (p.releve.blocages.length > 0) return { error: p.releve.blocages.join(" ") };
    total = p.releve.total;
    tiers = { proprietaire_id: null, prestataire_id: p.id };
    contenu = {
      emetteur,
      tiers: { nom: p.nom },
      sections: [{ titre: `Missions terminées, ${periode.toLowerCase()}`, lignes: p.releve.missions, total }],
      missionIds: p.releve.missionIds,
      synthese: [{ libelle: "Total dû", montant: total, fort: true }],
      mentions: ["Ce relevé récapitule les missions réalisées. Il ne remplace pas la facture du prestataire lorsque celle-ci est obligatoire."],
    };
  } else {
    const p = donnees.proprietaires.find((x) => x.id === tiersId);
    if (!p) return { error: "Propriétaire introuvable, ou sans logement." };
    if (p.releve.blocages.length > 0) return { error: p.releve.blocages.join(" ") };
    const r = p.releve;
    tiers = { proprietaire_id: p.id, prestataire_id: null };
    const assujetti = emetteur.regimeTva === "assujetti";

    if (type === "releve_proprietaire") {
      total = r.netAReverser;
      contenu = {
        emetteur,
        tiers: { nom: p.nom, adresse: p.ville },
        sections: [
          { titre: `Séjours terminés, ${periode.toLowerCase()}`, lignes: r.sejours, total: r.revenus },
          ...(r.frais.length > 0 ? [{ titre: "Frais", lignes: r.frais, total: r.totalFrais }] : []),
        ],
        synthese: [
          { libelle: "Revenus des séjours", montant: r.revenus },
          { libelle: `Commission de gestion (${r.tauxCommission} %)${assujetti ? " hors taxes" : ""}`, montant: -r.commissionHt },
          ...(assujetti ? [{ libelle: `TVA sur la commission (${emetteur.tauxTva} %)`, montant: -r.commissionTva }] : []),
          ...(r.totalFrais > 0 ? [{ libelle: "Frais", montant: -r.totalFrais }] : []),
          { libelle: "Net à vous reverser", montant: r.netAReverser, fort: true },
        ],
        mentions: ["Relevé de gestion établi à partir des séjours terminés dans le mois."],
      };
    } else {
      const manque = mentionsManquantes(emetteur);
      if (manque.length > 0) return { error: `Une facture exige vos mentions légales. Il manque : ${manque.join(", ")}. Complétez les réglages de facturation.` };
      if (r.commissionHt <= 0) return { error: "Aucune commission à facturer ce mois-ci." };
      total = r.commissionTtc;
      contenu = {
        emetteur,
        tiers: { nom: p.nom, adresse: p.ville },
        sections: [
          {
            titre: "Prestation",
            lignes: [{ libelle: `Commission de gestion locative, ${periode.toLowerCase()}`, detail: `${r.tauxCommission} % de ${r.revenus.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} € de revenus locatifs`, montant: r.commissionHt }],
            total: r.commissionHt,
          },
        ],
        synthese: [
          { libelle: "Total hors taxes", montant: r.commissionHt },
          ...(assujetti ? [{ libelle: `TVA (${emetteur.tauxTva} %)`, montant: r.commissionTva }] : []),
          { libelle: assujetti ? "Total toutes taxes comprises" : "Total", montant: r.commissionTtc, fort: true },
        ],
        mentions: [
          ...(assujetti ? [] : ["TVA non applicable, art. 293 B du CGI."]),
          `Prestation réalisée en ${periode.toLowerCase()}.`,
          ...(emetteur.conditionsPaiement ? [emetteur.conditionsPaiement] : []),
        ],
      };
    }
  }

  // Déjà émis ? On le dit avant de consommer un numéro.
  const colonne = tiers.proprietaire_id ? "proprietaire_id" : "prestataire_id";
  const { data: existant } = await supabase.from("document_facturation").select("numero").eq("type", type).eq("periode", mois).eq(colonne, tiersId).maybeSingle<{ numero: string }>();
  if (existant) return { error: `Ce document existe déjà pour ce mois : ${existant.numero}.` };

  // Numéro et enregistrement en une seule opération (fonction SQL de la migration 0039) :
  // si l'enregistrement échoue (double clic), le numéro n'est pas consommé.
  const annee = Number(aujourdhuiParis().slice(0, 4));
  const { data: emis, error } = await supabase
    .rpc("emettre_document_facturation", {
      p_type: type,
      p_prefixe: TYPES_DOCUMENT[type].prefixe,
      p_annee: annee,
      p_periode: mois,
      p_proprietaire: tiers.proprietaire_id,
      p_prestataire: tiers.prestataire_id,
      p_contenu: contenu,
      p_total: total.toFixed(2),
    })
    .returns<{ id: string; numero: string }[]>();
  const cree = Array.isArray(emis) ? emis[0] : null;
  if (error || !cree) {
    return { error: error?.code === "23505" ? "Ce document vient d'être émis pour ce mois : rechargez la page." : "L'émission a échoué. Réessayez." };
  }
  const numero = cree.numero;

  await ecrireAuJournal({ activite: "ft", type: "emission_document", entiteType: "document_facturation", entiteId: cree.id, decision: `${TYPES_DOCUMENT[type].libelle} ${numero} émis pour ${periode.toLowerCase()}`, auteur: "gerant" });
  revalidatePath(PAGE);
  return { error: null, success: `${TYPES_DOCUMENT[type].libelle} ${numero} émis.` };
}

/** Marque un document comme réglé (ou retire la marque). Un relevé de prestataire réglé marque aussi ses missions payées. */
export async function marquerDocumentPaye(documentId: string, paye: boolean): Promise<void> {
  await assertRole("admin");
  if (!UUID.test(documentId)) return;

  const supabase = await createClient();
  const { data: document } = await supabase
    .from("document_facturation")
    .select("type, numero, periode, prestataire_id, contenu")
    .eq("id", documentId)
    .maybeSingle<{ type: string; numero: string; periode: string; prestataire_id: string | null; contenu: { missionIds?: string[] } | null }>();
  if (!document) return;

  const maintenant = new Date().toISOString();
  await supabase.from("document_facturation").update({ paye_le: paye ? maintenant : null }).eq("id", documentId);
  if (document.type === "releve_prestataire" && document.prestataire_id) {
    // Seules les missions inscrites sur le relevé changent : une mission terminée
    // après l'émission n'y figure pas et reste à régler à part.
    const ids = (document.contenu?.missionIds ?? []).filter((id) => UUID.test(id));
    if (ids.length > 0) {
      await supabase.from("menage").update({ paye_le: paye ? maintenant : null, updated_at: maintenant }).in("id", ids);
    }
    revalidatePath("/admin/menages/equipe");
  }
  await ecrireAuJournal({ activite: "ft", type: "reglement_document", entiteType: "document_facturation", entiteId: documentId, decision: `${document.numero} ${paye ? "marqué réglé" : "démarqué"}`, auteur: "gerant" });
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/${documentId}`);
}
