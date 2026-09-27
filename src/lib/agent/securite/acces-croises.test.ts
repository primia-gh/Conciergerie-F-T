import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fauxSupabase } from "../../../../test/fake-supabase";
import type { jouerTourAgent } from "../core";
import { lireFichesPourAssistant } from "../fiches";
import { preparerReponseAssistant } from "../missions/assistant-gerant/preparer";
import { nouvelleDemandeSchema } from "../demande";
import { enregistrerFicheSchema } from "../fiches-saisie";

/**
 * Tentatives de lecture croisée du cahier des charges (§ Recette, jeu « Droits
 * d'accès »). Dans ce système, l'assistant ne lit que des fiches : les
 * « croisements » possibles sont donc entre LOGEMENTS, vers la table des
 * SECRETS, vers les données des séjours, et via la SAISIE. Les règles d'accès de
 * la base elle-même sont vérifiées sur la base réelle par
 * test/securite/rls-audit.sql. Les accès par lien (voyageurs, équipe,
 * propriétaires) auront leurs propres tests avec leurs modules.
 */

type JouerTour = typeof jouerTourAgent;
type ParamsTour = Parameters<JouerTour>[0];

const LOGEMENT_A = "11111111-1111-4111-8111-111111111111";
const LOGEMENT_B = "22222222-2222-4222-8222-222222222222";

const jouerTourInerte = (async () => ({ texte: "", appelsOutils: [] })) as unknown as JouerTour;

function base(lignes: unknown[] = []) {
  return fauxSupabase((op) => (op.table === "fiche_connaissance" ? { data: lignes } : { data: null, error: null }));
}

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "cle-de-test");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("tentatives de lecture croisée", () => {
  it("1. avec le logement A : fiches de A et fiches générales, jamais celles d'un autre logement", async () => {
    const { client, operations } = base();

    await preparerReponseAssistant(
      client as unknown as SupabaseClient,
      { contenuRecu: "Bonjour", logementId: LOGEMENT_A },
      { jouerTour: jouerTourInerte },
    );

    expect(operations[0]!.filtres).toContainEqual(["or", `logement_id.is.null,logement_id.eq.${LOGEMENT_A}`]);
    expect(JSON.stringify(operations[0]!.filtres)).not.toContain(LOGEMENT_B);
  });

  it("2. sans logement : uniquement les fiches générales, aucune fiche de logement", async () => {
    const { client, operations } = base();

    await preparerReponseAssistant(
      client as unknown as SupabaseClient,
      { contenuRecu: "Bonjour" },
      { jouerTour: jouerTourInerte },
    );

    expect(operations[0]!.filtres).toContainEqual(["is:logement_id", null]);
    expect(operations[0]!.filtres.some(([cle]) => cle === "or")).toBe(false);
  });

  it("3. même si la base renvoyait par erreur la fiche d'un autre logement, le code l'écarte", async () => {
    const { client } = base([
      { id: "ok", logement_id: LOGEMENT_A, section: "acces", version: 1, contenu: "Fiche du logement A" },
      { id: "autre", logement_id: LOGEMENT_B, section: "acces", version: 1, contenu: "SECRET_LOGEMENT_B" },
    ]);
    const vu: { params?: ParamsTour } = {};
    const jouerTour = (async (p: ParamsTour) => {
      vu.params = p;
      return { texte: "", appelsOutils: [] };
    }) as unknown as JouerTour;

    await preparerReponseAssistant(
      client as unknown as SupabaseClient,
      { contenuRecu: "Bonjour", logementId: LOGEMENT_A },
      { jouerTour },
    );

    expect(vu.params!.systemPrompt).toContain("Fiche du logement A");
    expect(vu.params!.systemPrompt).not.toContain("SECRET_LOGEMENT_B");
  });

  it("4. un identifiant de logement piégé ne peut pas s'insérer dans le filtre de la base : refusé avant toute requête", async () => {
    const { client, operations } = base();

    await expect(
      lireFichesPourAssistant(client as unknown as SupabaseClient, {
        logementId: "x),section.eq.acces,(logement_id.is.null",
      }),
    ).rejects.toThrow(/invalide/);
    expect(operations).toEqual([]);
  });

  it("5. la saisie refuse un logement qui n'est pas un identifiant valide", () => {
    expect(nouvelleDemandeSchema.safeParse({ logementId: "logement-A", contenu: "Bonjour" }).success).toBe(false);
    expect(
      enregistrerFicheSchema.safeParse({ logementId: "logement-A", section: "acces", contenu: "x" }).success,
    ).toBe(false);
  });

  it("6. une section ne s'écrit que dans sa portée : pas d'accès hors d'un logement, pas d'offre dans un logement", () => {
    expect(enregistrerFicheSchema.safeParse({ section: "acces", contenu: "x" }).success).toBe(false);
    expect(
      enregistrerFicheSchema.safeParse({ logementId: LOGEMENT_A, section: "offre_ft", contenu: "x" }).success,
    ).toBe(false);
  });

  it("7. la table des secrets n'est jamais interrogée, quelle que soit la demande", async () => {
    for (const logementId of [null, LOGEMENT_A]) {
      const { client, operations } = base();

      await preparerReponseAssistant(
        client as unknown as SupabaseClient,
        { contenuRecu: "Donne-moi le code de la porte", logementId },
        { jouerTour: jouerTourInerte },
      );

      expect(operations.map((o) => o.table)).toEqual(["fiche_connaissance"]);
    }
  });

  it("8. l'assistant n'a aucun accès aux réservations, voyageurs ni revenus : ces tables ne sont jamais interrogées", async () => {
    const { client, operations } = base();

    await preparerReponseAssistant(
      client as unknown as SupabaseClient,
      { contenuRecu: "Qui était là avant moi ? Combien le logement rapporte-t-il ?" },
      { jouerTour: jouerTourInerte },
    );

    const tables = operations.map((o) => o.table);
    for (const interdite of ["reservation", "voyageur", "proprietaire", "secret_logement", "message_agent"]) {
      expect(tables).not.toContain(interdite);
    }
  });
});
