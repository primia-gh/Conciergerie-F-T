"use client";

import { useActionState, useState, useTransition } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import type { StatutMission } from "@/lib/menages";
import {
  activerPrestataire,
  attribuerMission,
  changerStatutMission,
  choisirPrestataireAttitre,
  choisirPrestataireRemplacant,
  confierAuRemplacant,
  creerMission,
  enregistrerPrestataire,
  marquerPayee,
  modifierMission,
  renouvelerLienPrestataire,
  type EtatFormulaire,
} from "@/server/gestion/menages";
import { noterMenage } from "@/server/gestion/pilotage";
import type { PrestataireMenage } from "./donnees";

const initial: EtatFormulaire = { error: null };
type Choix = { id: string; nom: string };

function Message({ etat }: { etat: EtatFormulaire }) {
  if (etat.error) {
    return (
      <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
        {etat.error}
      </p>
    );
  }
  return etat.success ? (
    <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
      {etat.success}
    </p>
  ) : null;
}

/** Liste déroulante qui enregistre dès qu'on change de choix (prestataire d'une mission ou d'un logement). */
export function ChoixPrestataire({
  cible,
  id,
  valeur,
  prestataires,
  libelle,
  vide,
}: {
  cible: "mission" | "logement" | "remplacant";
  id: string;
  valeur: string | null;
  prestataires: Choix[];
  libelle: string;
  vide: string;
}) {
  const [enCours, demarrer] = useTransition();
  const action = cible === "mission" ? attribuerMission.bind(null, id) : cible === "remplacant" ? choisirPrestataireRemplacant.bind(null, id) : choisirPrestataireAttitre.bind(null, id);

  return (
    <NativeSelect
      aria-label={libelle}
      name="prestataireId"
      defaultValue={valeur ?? ""}
      disabled={enCours}
      className="w-full sm:w-56"
      onChange={(e) => {
        const donnees = new FormData();
        donnees.set("prestataireId", e.currentTarget.value);
        demarrer(() => action(donnees));
      }}
    >
      <option value="">{vide}</option>
      {prestataires.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nom}
        </option>
      ))}
    </NativeSelect>
  );
}

/** Bouton d'action immédiate sur une mission ou un prestataire. */
export function BoutonAction({
  action,
  children,
  variante = "secondary",
  confirmer,
}: {
  action:
    | { type: "statut"; id: string; statut: StatutMission }
    | { type: "payee"; id: string; payee: boolean }
    | { type: "actif"; id: string; actif: boolean }
    | { type: "lien"; id: string };
  children: React.ReactNode;
  variante?: "secondary" | "ghost" | "primary";
  /** Texte du second clic, pour une action sur laquelle on ne revient pas facilement. */
  confirmer?: string;
}) {
  const [enCours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);

  const executer = () =>
    demarrer(async () => {
      if (action.type === "statut") await changerStatutMission(action.id, action.statut);
      else if (action.type === "payee") await marquerPayee(action.id, action.payee);
      else if (action.type === "actif") await activerPrestataire(action.id, action.actif);
      else await renouvelerLienPrestataire(action.id);
      setDemande(false);
    });

  if (confirmer && demande) {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="danger" size="sm" disabled={enCours} onClick={executer}>
          {enCours ? "…" : confirmer}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
          Non
        </Button>
      </span>
    );
  }
  return (
    <Button type="button" variant={variante} size="sm" disabled={enCours} aria-busy={enCours} onClick={confirmer ? () => setDemande(true) : executer}>
      {children}
    </Button>
  );
}

/** Montant et consignes d'une mission. */
export function FormulaireMission({ id, montant, note }: { id: string; montant: number | null; note: string | null }) {
  const [etat, action, enCours] = useActionState(modifierMission.bind(null, id), initial);
  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`montant-${id}`}>Montant, en €</Label>
          <Input id={`montant-${id}`} name="montant" inputMode="decimal" defaultValue={montant ?? ""} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`note-${id}`}>Consignes pour le prestataire</Label>
          <Input id={`note-${id}`} name="note" maxLength={600} defaultValue={note ?? ""} disabled={enCours} />
        </div>
      </div>
      <Message etat={etat} />
      <Button type="submit" size="sm" variant="secondary" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

/** Ajout d'un ménage hors séjour ou d'une intervention. */
export function FormulaireNouvelleMission({ logements, prestataires }: { logements: Choix[]; prestataires: Choix[] }) {
  const [etat, action, enCours] = useActionState(creerMission, initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-type">Nature</Label>
          <NativeSelect id="mission-type" name="type" defaultValue="menage" disabled={enCours}>
            <option value="menage">Ménage</option>
            <option value="intervention">Intervention (réparation, linge, contrôle…)</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-date">Date</Label>
          <Input id="mission-date" name="date" type="date" required disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-logement">Logement</Label>
          <NativeSelect id="mission-logement" name="logementId" required defaultValue="" disabled={enCours}>
            <option value="" disabled>
              Choisir…
            </option>
            {logements.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-prestataire">Prestataire (facultatif)</Label>
          <NativeSelect id="mission-prestataire" name="prestataireId" defaultValue="" disabled={enCours}>
            <option value="">À attribuer plus tard</option>
            {prestataires.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-montant">Montant, en €</Label>
          <Input id="mission-montant" name="montant" inputMode="decimal" disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mission-note">Consignes (facultatif)</Label>
          <Input id="mission-note" name="note" maxLength={600} disabled={enCours} />
        </div>
      </div>
      <Message etat={etat} />
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Ajouter la mission"}
      </Button>
    </form>
  );
}

/** Ajout ou modification d'un prestataire. */
export function FormulairePrestataire({ prestataire }: { prestataire?: PrestataireMenage }) {
  const [etat, action, enCours] = useActionState(enregistrerPrestataire, initial);
  const cleFormulaire = useCleFormulaire(etat);
  const p = prestataire;
  const cle = p?.id ?? "nouveau";
  return (
    <form key={p ? cle : cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-nom-${cle}`}>Nom</Label>
          <Input id={`p-nom-${cle}`} name="nom" required maxLength={120} defaultValue={p?.nom} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-metier-${cle}`}>Métier</Label>
          <Input id={`p-metier-${cle}`} name="metier" maxLength={60} placeholder="Ménage" defaultValue={p?.metier} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-tel-${cle}`}>Téléphone (facultatif)</Label>
          <Input id={`p-tel-${cle}`} name="telephone" type="tel" maxLength={30} defaultValue={p?.telephone ?? ""} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-email-${cle}`}>E-mail (facultatif)</Label>
          <Input id={`p-email-${cle}`} name="email" type="email" maxLength={160} defaultValue={p?.email ?? ""} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-mode-${cle}`}>Rémunération</Label>
          <NativeSelect id={`p-mode-${cle}`} name="modeTarif" defaultValue={p?.modeTarif ?? "forfait"} disabled={enCours}>
            <option value="forfait">Au forfait, par mission</option>
            <option value="horaire">À l&apos;heure</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`p-tarif-${cle}`}>Tarif, en € (facultatif)</Label>
          <Input id={`p-tarif-${cle}`} name="tarif" inputMode="decimal" defaultValue={p?.tarif ?? ""} disabled={enCours} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`p-zone-${cle}`}>Secteur (facultatif)</Label>
        <Input id={`p-zone-${cle}`} name="zone" maxLength={120} defaultValue={p?.zone ?? ""} disabled={enCours} />
      </div>
      <Message etat={etat} />
      <Button type="submit" variant={p ? "secondary" : "primary"} disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : p ? "Enregistrer" : "Ajouter le prestataire"}
      </Button>
    </form>
  );
}

/** Avis du Gérant sur un ménage terminé : cinq étoiles, un nouveau clic sur la note en place la retire. */
export function NoteMenage({ id, note }: { id: string; note: number | null }) {
  const [enCours, demarrer] = useTransition();
  return (
    <span role="group" aria-label="Qualité du ménage" className="flex items-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={enCours}
          aria-pressed={note === n}
          aria-label={`${n} sur 5`}
          onClick={() => demarrer(() => noterMenage(id, note === n ? 0 : n))}
          className="flex h-11 w-7 items-center justify-center text-fg-faint transition-colors hover:text-accent disabled:opacity-40"
        >
          <Star aria-hidden="true" className={`h-4 w-4 ${note !== null && n <= note ? "fill-accent text-accent" : ""}`} />
        </button>
      ))}
    </span>
  );
}

/** Confie une mission non confirmée au remplaçant du logement, en deux clics. */
export function BoutonRemplacant({ missionId, nom }: { missionId: string; nom: string }) {
  const [enCours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <Button type="button" variant="secondary" size="sm" onClick={() => setDemande(true)}>
        Confier au remplaçant
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="primary" size="sm" disabled={enCours} onClick={() => demarrer(() => confierAuRemplacant(missionId))}>
        {enCours ? "Changement…" : `Oui, confier à ${nom}`}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
        Annuler
      </Button>
    </span>
  );
}
