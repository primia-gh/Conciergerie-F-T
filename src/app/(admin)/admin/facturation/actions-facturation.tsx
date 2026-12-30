"use client";

import { useActionState, useState, useTransition } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import type { Emetteur, TypeDocument } from "@/lib/facturation";
import { definirTauxCommission, emettreDocument, enregistrerReglages, marquerDocumentPaye, type EtatFormulaire } from "@/server/gestion/facturation";

const initial: EtatFormulaire = { error: null };

/** Émettre un document : deux clics, car un document émis ne se modifie plus. */
export function BoutonEmettre({ type, tiersId, mois, libelle, impossible }: { type: TypeDocument; tiersId: string; mois: string; libelle: string; impossible?: string }) {
  const [etat, setEtat] = useState<EtatFormulaire>(initial);
  const [demande, setDemande] = useState(false);
  const [enCours, demarrer] = useTransition();

  if (impossible) {
    return (
      <p className="text-xs leading-relaxed text-fg-muted">
        <span className="font-medium text-fg">{libelle}</span> : {impossible}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {demande ? (
        <span className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={enCours}
            onClick={() =>
              demarrer(async () => {
                setEtat(await emettreDocument(type, tiersId, mois));
                setDemande(false);
              })
            }
          >
            {enCours ? "Émission…" : "Oui, émettre (définitif)"}
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
            Non
          </Button>
        </span>
      ) : (
        <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setDemande(true)}>
          {libelle}
        </Button>
      )}
      {etat.error && (
        <p role="alert" className="text-xs text-danger">
          {etat.error}
        </p>
      )}
      {etat.success && (
        <p role="status" className="text-xs text-success">
          {etat.success}
        </p>
      )}
    </div>
  );
}

export function BoutonRegle({ id, paye }: { id: string; paye: boolean }) {
  const [enCours, demarrer] = useTransition();
  return (
    <Button type="button" variant={paye ? "ghost" : "secondary"} size="sm" disabled={enCours} onClick={() => demarrer(() => marquerDocumentPaye(id, !paye))}>
      {paye ? "Démarquer" : "Marquer réglé"}
    </Button>
  );
}

export function BoutonImprimer() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer aria-hidden="true" className="h-4 w-4" />
      Imprimer ou enregistrer en PDF
    </Button>
  );
}

/** Taux de commission d'un propriétaire : enregistré en quittant le champ. */
export function ChampTaux({ proprietaireId, nom, taux }: { proprietaireId: string; nom: string; taux: number | null }) {
  const [enCours, demarrer] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm text-fg-muted">
      <input
        type="text"
        inputMode="decimal"
        name="tauxCommission"
        defaultValue={taux ?? ""}
        disabled={enCours}
        aria-label={`Taux de commission de ${nom}, en pourcentage`}
        placeholder="—"
        className="h-11 w-20 rounded-md border border-border bg-surface px-3 text-right text-sm text-fg outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
        onBlur={(e) => {
          if (e.currentTarget.value.trim() === String(taux ?? "")) return;
          const donnees = new FormData();
          donnees.set("tauxCommission", e.currentTarget.value);
          demarrer(() => definirTauxCommission(proprietaireId, donnees));
        }}
      />
      %
    </label>
  );
}

/** Mentions de l'émetteur, TVA et options. */
export function FormulaireReglages({ emetteur: e }: { emetteur: Emetteur }) {
  const [etat, action, enCours] = useActionState(enregistrerReglages, initial);
  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-8">
      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Votre entreprise</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="raisonSociale">Raison sociale</Label>
          <Input id="raisonSociale" name="raisonSociale" maxLength={160} defaultValue={e.raisonSociale ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="siret">Numéro SIRET (14 chiffres)</Label>
          <Input id="siret" name="siret" inputMode="numeric" maxLength={20} defaultValue={e.siret ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="adresse">Adresse</Label>
          <Input id="adresse" name="adresse" maxLength={300} defaultValue={e.adresse ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mail (facultatif)</Label>
          <Input id="email" name="email" type="email" maxLength={160} defaultValue={e.email ?? ""} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telephone">Téléphone (facultatif)</Label>
          <Input id="telephone" name="telephone" type="tel" maxLength={30} defaultValue={e.telephone ?? ""} />
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">TVA</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="regimeTva">Régime</Label>
          <NativeSelect id="regimeTva" name="regimeTva" defaultValue={e.regimeTva ?? ""}>
            <option value="">À préciser avec votre comptable</option>
            <option value="franchise">Franchise en base : pas de TVA facturée</option>
            <option value="assujetti">Soumis à la TVA</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tauxTva">Taux de TVA, en % (si vous y êtes soumis)</Label>
          <Input id="tauxTva" name="tauxTva" inputMode="decimal" defaultValue={e.tauxTva} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Relevé du propriétaire</legend>
        {(
          [
            ["refacturerMenages", "Déduire du relevé les ménages et interventions du mois", e.refacturerMenages],
            ["refacturerIncidents", "Déduire du relevé le coût réel des incidents résolus dans le mois", e.refacturerIncidents],
          ] as const
        ).map(([nom, libelle, coche]) => (
          <label key={nom} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
            <input type="checkbox" name={nom} defaultChecked={coche} className="h-5 w-5 accent-[var(--color-accent)]" />
            {libelle}
          </label>
        ))}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="conditionsPaiement">Conditions de paiement écrites sur les factures (facultatif)</Label>
          <textarea
            id="conditionsPaiement"
            name="conditionsPaiement"
            rows={3}
            maxLength={1000}
            defaultValue={e.conditionsPaiement ?? ""}
            placeholder="Délai de paiement, pénalités de retard… à reprendre de votre comptable."
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-base text-fg outline-none placeholder:text-fg-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 sm:text-sm"
          />
        </div>
      </fieldset>

      {etat.error && (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {etat.error}
        </p>
      )}
      {etat.success && (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          {etat.success}
        </p>
      )}
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Enregistrer les réglages"}
      </Button>
    </form>
  );
}
