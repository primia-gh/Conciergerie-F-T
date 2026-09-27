import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fauxSupabase } from "../../../../../test/fake-supabase";

const { createServiceClient, lireNiveauAutonomie, ecrireAuJournal } = vi.hoisted(() => ({
  createServiceClient: vi.fn(),
  lireNiveauAutonomie: vi.fn(),
  ecrireAuJournal: vi.fn(),
}));

vi.mock("@/lib/supabase/service", () => ({ createServiceClient }));
vi.mock("@/lib/agent/regles", () => ({ lireNiveauAutonomie }));
vi.mock("@/lib/agent/journal", () => ({ ecrireAuJournal }));

import { GET } from "./route";

const avecSecret = () => new Request("http://localhost/api/cron/relances", { headers: { authorization: "Bearer secret-de-test" } });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", "secret-de-test");
  vi.stubEnv("RESEND_API_KEY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("relance quotidienne des prospects", () => {
  it("refuse une requête sans le secret de la tâche planifiée", async () => {
    const reponse = await GET(new Request("http://localhost/api/cron/relances"));

    expect(reponse.status).toBe(401);
    expect(createServiceClient).not.toHaveBeenCalled();
  });

  it.each([
    ["réglée sur « Propose »", "propose"],
    ["réglée sur « Agit après validation »", "agit_apres_validation"],
    ["absente de la base", null],
  ])("n'envoie rien quand la tâche est %s", async (_cas, niveau) => {
    const { client, operations } = fauxSupabase(() => ({ data: [], error: null }));
    createServiceClient.mockReturnValue(client);
    lireNiveauAutonomie.mockResolvedValue(niveau);

    const reponse = await GET(avecSecret());

    expect(await reponse.json()).toMatchObject({ ok: true, relancesEnvoyees: 0 });
    expect(operations).toEqual([]);
    expect(ecrireAuJournal).not.toHaveBeenCalled();
  });

  it("ne cherche des prospects à relancer que si la tâche est réglée sur « Agit seul »", async () => {
    const { client, operations } = fauxSupabase(() => ({ data: [], error: null }));
    createServiceClient.mockReturnValue(client);
    lireNiveauAutonomie.mockResolvedValue("agit_seul");

    const reponse = await GET(avecSecret());

    expect(await reponse.json()).toEqual({ ok: true, relancesEnvoyees: 0 });
    expect(operations.map((o) => o.table)).toEqual(["bien_prospect"]);
  });
});
