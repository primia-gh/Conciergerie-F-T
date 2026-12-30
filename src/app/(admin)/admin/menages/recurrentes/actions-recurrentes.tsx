"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { enregistrerTache, supprimerTache, type EtatFormulaire } from "@/server/gestion/recurrence";

export type Choix = { id: string; nom: string };
export type TacheEcran = {
  id: string;
  logementId: string;
  prestataireId: string | null;
  nom: string;
  intervalle: number;
  unite: string;
  prochaineDate: string;
  montant: number | null;
  consignes: string | null;
  actif: boolean;
};

const initial: EtatFormulaire = { error: null };

/** Formulaire d'une tâche récurrente (ou d'une nouvelle tâche si `tache` est vide). */
export function FormulaireTache({ tache, logements, prestataires, aujourdhui }: { tache: TacheEcran | null; logements: Choix[]; prestataires: Choix[]; aujourdhui: string }) {
  const [etat, action, enCours] = useActionState(enregistrerTache.bind(null, tache?.id ?? ""), initial);
  // Une nouvelle tâche se vide après un ajout réussi ; une tâche existante garde sa saisie.
  const cle = useCleFormulaire(etat);
  const id = tache?.id ?? "nouvelle";

  return (
    <form key={tache ? undefined : cle} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`nom-${id}`}>Nom de la tâche</Label>
          <Input id={`nom-${id}`} name="nom" required maxLength={100} placeholder="Inspection, entretien de la chaudière…" defaultValue={tache?.nom ?? ""} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`logement-${id}`}>Logement</Label>
          <NativeSelect id={`logement-${id}`} name="logementId" required defaultValue={tache?.logementId ?? ""} disabled={enCours}>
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
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`intervalle-${id}`}>Tous les</Label>
          <Input id={`intervalle-${id}`} name="intervalle" type="number" min={1} max={365} required defaultValue={tache?.intervalle ?? 3} disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`unite-${id}`}>Unité</Label>
          <NativeSelect id={`unite-${id}`} name="unite" defaultValue={tache?.unite ?? "mois"} disabled={enCours}>
            <option value="jour">jours</option>
            <option value="semaine">semaines</option>
            <option value="mois">mois</option>
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`date-${id}`}>Prochaine fois le</Label>
          <Input id={`date-${id}`} name="prochaineDate" type="date" min={aujourdhui} required defaultValue={tache?.prochaineDate ?? ""} disabled={enCours} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`prestataire-${id}`}>Prestataire (facultatif)</Label>
          <NativeSelect id={`prestataire-${id}`} name="prestataireId" defaultValue={tache?.prestataireId ?? ""} disabled={enCours}>
            <option value="">À attribuer mission par mission</option>
            {prestataires.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`montant-${id}`}>Montant par mission, en € (facultatif)</Label>
          <Input id={`montant-${id}`} name="montant" inputMode="decimal" defaultValue={tache?.montant ?? ""} disabled={enCours} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`consignes-${id}`}>Consignes (facultatif)</Label>
        <Textarea id={`consignes-${id}`} name="consignes" rows={3} maxLength={600} defaultValue={tache?.consignes ?? ""} disabled={enCours} />
        <p className="text-xs text-fg-muted">Le prestataire les lit sur sa page, avec le nom de la tâche.</p>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
        <input type="checkbox" name="actif" defaultChecked={tache?.actif ?? true} disabled={enCours} className="h-5 w-5 accent-[var(--color-accent)]" />
        Créer les missions automatiquement
      </label>
      {etat.error && (
        <p role="alert" className="text-sm text-danger">
          {etat.error}
        </p>
      )}
      {etat.success && (
        <p role="status" className="text-sm text-success">
          {etat.success}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={enCours}>
          {enCours ? "Enregistrement…" : tache ? "Enregistrer" : "Ajouter la tâche"}
        </Button>
        {tache && <BoutonSupprimer id={tache.id} />}
      </div>
    </form>
  );
}

function BoutonSupprimer({ id }: { id: string }) {
  const [enCours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setDemande(true)}>
        Supprimer
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="danger" size="sm" disabled={enCours} onClick={() => demarrer(() => supprimerTache(id))}>
        {enCours ? "Suppression…" : "Oui, supprimer (les missions déjà créées restent)"}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
        Annuler
      </Button>
    </span>
  );
}
