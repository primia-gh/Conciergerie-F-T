"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { DECLENCHEURS, LIBELLE_DECLENCHEUR } from "@/lib/messages";
import { enregistrerModele, supprimerModele, type EtatFormulaire } from "@/server/gestion/messages";

export type ModeleEcran = { id: string; nom: string; contenu: string; declencheur: string; decalageJours: number; heure: number; actif: boolean };

const initial: EtatFormulaire = { error: null };

/** Formulaire d'un modèle (ou d'un nouveau modèle si `modele` est vide). */
export function FormulaireModele({ modele }: { modele: ModeleEcran | null }) {
  const [etat, action, enCours] = useActionState(enregistrerModele.bind(null, modele?.id ?? ""), initial);
  // Un nouveau modèle se vide après un ajout réussi ; un modèle existant garde sa saisie.
  const cle = useCleFormulaire(etat);
  const [declencheur, setDeclencheur] = useState(modele?.declencheur ?? "arrivee");
  const id = modele?.id ?? "nouveau";
  const programme = declencheur === "arrivee" || declencheur === "depart";

  return (
    <form key={modele ? undefined : cle} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`nom-${id}`}>Nom du modèle</Label>
        <Input id={`nom-${id}`} name="nom" required maxLength={80} defaultValue={modele?.nom ?? ""} disabled={enCours} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`declencheur-${id}`}>Moment</Label>
          <NativeSelect id={`declencheur-${id}`} name="declencheur" value={declencheur} onChange={(e) => setDeclencheur(e.target.value)} disabled={enCours}>
            {DECLENCHEURS.map((d) => (
              <option key={d} value={d}>
                {LIBELLE_DECLENCHEUR[d]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`decalage-${id}`}>Jours avant (−) ou après (+)</Label>
          <Input id={`decalage-${id}`} name="decalageJours" type="number" min={-60} max={60} defaultValue={modele?.decalageJours ?? 0} disabled={enCours || !programme} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`heure-${id}`}>À partir de (heure, 0 à 23)</Label>
          <Input id={`heure-${id}`} name="heure" type="number" min={0} max={23} defaultValue={modele?.heure ?? 9} disabled={enCours || !programme} />
        </div>
      </div>
      {/* Un champ désactivé n'est pas envoyé : on renvoie alors les valeurs en place. */}
      {!programme && (
        <>
          <input type="hidden" name="decalageJours" value={modele?.decalageJours ?? 0} />
          <input type="hidden" name="heure" value={modele?.heure ?? 9} />
        </>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`contenu-${id}`}>Message</Label>
        <Textarea id={`contenu-${id}`} name="contenu" rows={8} maxLength={4000} defaultValue={modele?.contenu ?? ""} disabled={enCours} className="min-h-40" />
        <p className="text-xs text-fg-muted">Tant que ce texte est vide, le modèle n&apos;est jamais proposé.</p>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm text-fg">
        <input type="checkbox" name="actif" defaultChecked={modele?.actif ?? true} disabled={enCours} className="h-5 w-5 accent-[var(--color-accent)]" />
        Proposer ce message automatiquement au moment prévu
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
          {enCours ? "Enregistrement…" : modele ? "Enregistrer" : "Ajouter le modèle"}
        </Button>
        {modele && <BoutonSupprimer id={modele.id} />}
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
      <Button type="button" variant="danger" size="sm" disabled={enCours} onClick={() => demarrer(() => supprimerModele(id))}>
        {enCours ? "Suppression…" : "Oui, supprimer ce modèle"}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
        Annuler
      </Button>
    </span>
  );
}
