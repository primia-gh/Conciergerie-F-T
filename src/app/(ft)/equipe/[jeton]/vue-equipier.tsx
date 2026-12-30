import Image from "next/image";
import { CalendarDays, CheckCircle2, MapPin, Sparkles, Wrench } from "lucide-react";
import { dateLongue } from "@/lib/dates";
import { LIBELLE_TYPE } from "@/lib/menages";
import { BoutonConfirmer, FormulaireTerminer } from "./actions-equipier";

export type MissionEquipier = {
  id: string;
  date: string;
  type: string;
  statut: string;
  montant: number | null;
  consignes: string | null;
  signalement: string | null;
  logement: string;
  adresse: string;
  arriveeLeMemeJour: boolean;
  /** Points à cocher pour terminer (vide : aucune check-list). */
  checklist: string[];
  photosDemandees: number;
};

const euros = (montant: number) => montant.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

function CarteMission({ mission, jeton, aujourdhui }: { mission: MissionEquipier; jeton: string; aujourdhui: string }) {
  const Icone = mission.type === "intervention" ? Wrench : Sparkles;
  const terminee = mission.statut === "termine";
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-accent">
            <CalendarDays aria-hidden="true" className="h-4 w-4" />
            {mission.date === aujourdhui ? "Aujourd'hui" : dateLongue(mission.date)}
          </p>
          <h3 className="mt-2 flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
            <Icone aria-hidden="true" className="h-5 w-5 text-accent" strokeWidth={1.5} />
            {LIBELLE_TYPE[mission.type] ?? mission.type} · {mission.logement}
          </h3>
        </div>
        {terminee ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-success/15 px-3 whitespace-nowrap py-1 text-xs font-medium text-success">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4" /> Terminée
          </span>
        ) : mission.statut === "confirme" ? (
          <span className="shrink-0 rounded-full bg-accent/15 px-3 whitespace-nowrap py-1 text-xs font-medium text-accent">Confirmée</span>
        ) : (
          <span className="shrink-0 rounded-full bg-warning/15 px-3 whitespace-nowrap py-1 text-xs font-medium text-warning">À confirmer</span>
        )}
      </div>
      {mission.adresse && (
        <p className="flex items-start gap-2 text-fg-muted">
          <MapPin aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-accent" />
          {mission.adresse}
        </p>
      )}
      {mission.arriveeLeMemeJour && !terminee && (
        <p className="rounded-xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm text-fg">
          Des voyageurs arrivent ce jour-là : le logement doit être prêt avant leur arrivée.
        </p>
      )}
      {mission.consignes && (
        <p className="rounded-xl bg-bg-subtle px-4 py-3 text-sm leading-relaxed text-fg">
          <span className="block text-xs font-medium tracking-wide text-fg-muted uppercase">Consignes</span>
          {mission.consignes}
        </p>
      )}
      {mission.montant !== null && <p className="text-sm text-fg-muted">Montant prévu : {euros(mission.montant)}</p>}
      {terminee ? (
        mission.signalement && <p className="text-sm text-fg-muted">Vous avez signalé : {mission.signalement}</p>
      ) : (
        <div className="flex flex-col gap-4 border-t border-border pt-4">
          {mission.statut === "planifie" && <BoutonConfirmer jeton={jeton} missionId={mission.id} />}
          {mission.date <= aujourdhui && <FormulaireTerminer jeton={jeton} missionId={mission.id} checklist={mission.checklist} photosDemandees={mission.photosDemandees} />}
        </div>
      )}
    </li>
  );
}

/** Page du prestataire : ses missions, pensée pour un téléphone (présentation seule). */
export function VueEquipier({ jeton, nom, aujourdhui, missions }: { jeton: string; nom: string; aujourdhui: string; missions: MissionEquipier[] }) {
  const ouvertes = missions.filter((m) => m.statut !== "termine");
  const duJour = ouvertes.filter((m) => m.date <= aujourdhui);
  const aVenir = ouvertes.filter((m) => m.date > aujourdhui);
  const terminees = missions.filter((m) => m.statut === "termine").reverse();

  const groupes: [string, MissionEquipier[], string][] = [
    ["À faire aujourd'hui", duJour, "Rien à faire aujourd'hui."],
    ["À venir", aVenir, "Aucune mission prévue pour l'instant."],
  ];

  return (
    <main id="contenu" className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-10 px-4 py-8 sm:py-12">
      <header className="flex flex-col gap-5">
        <p className="flex items-center gap-3 font-display text-lg font-semibold tracking-tight">
          <Image src="/brand/cle-ft-clair.svg" alt="" width={36} height={40} className="h-10 w-auto" unoptimized />
          Conciergerie F&amp;T
        </p>
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Mes missions</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em]">Bonjour {nom}</h1>
          <p className="mt-3 leading-relaxed text-fg-muted">
            Confirmez vos missions dès que vous les voyez, puis déclarez-les terminées une fois sur place.
          </p>
        </div>
      </header>

      {groupes.map(([titre, liste, vide]) => (
        <section key={titre} aria-label={titre} className="flex flex-col gap-4">
          <h2 className="text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">
            {titre} {liste.length > 0 && <span className="ml-1 rounded-full bg-surface px-2 py-0.5 tracking-normal text-fg">{liste.length}</span>}
          </h2>
          {liste.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-fg-muted">{vide}</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {liste.map((mission) => (
                <CarteMission key={mission.id} mission={mission} jeton={jeton} aujourdhui={aujourdhui} />
              ))}
            </ul>
          )}
        </section>
      ))}

      {terminees.length > 0 && (
        <section aria-label="Terminées ces sept derniers jours" className="flex flex-col gap-4">
          <h2 className="text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Terminées ces sept derniers jours</h2>
          <ul className="flex flex-col gap-4">
            {terminees.map((mission) => (
              <CarteMission key={mission.id} mission={mission} jeton={jeton} aujourdhui={aujourdhui} />
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed text-fg-muted">
        Ce lien est personnel : ne le transférez pas. Une question ? Contactez la conciergerie.
      </p>
    </main>
  );
}
