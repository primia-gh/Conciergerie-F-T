"use client";

import { useActionState, useState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { CATEGORIES_STOCK } from "@/lib/pilotage";
import { ajouterArticle, ajusterStock, changerSeuil, supprimerArticle, type EtatFormulaire } from "@/server/gestion/pilotage";

const initial: EtatFormulaire = { error: null };

/** Quantité d'un article : moins un, plus un, et le seuil d'alerte. */
export function ReglageArticle({ id, nom, quantite, seuil }: { id: string; nom: string; quantite: number; seuil: number }) {
  const [enCours, demarrer] = useTransition();
  const [confirmer, setConfirmer] = useState(false);
  const rond = "flex h-11 w-11 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-bg-subtle disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <button type="button" className={rond} disabled={enCours || quantite === 0} onClick={() => demarrer(() => ajusterStock(id, -1))} aria-label={`Retirer un : ${nom}`}>
          <Minus aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="min-w-10 text-center font-display text-2xl font-semibold text-fg tabular-nums" aria-live="polite">
          {quantite}
        </span>
        <button type="button" className={rond} disabled={enCours} onClick={() => demarrer(() => ajusterStock(id, 1))} aria-label={`Ajouter un : ${nom}`}>
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-fg-muted">
        Alerte à
        <input
          type="number"
          name="seuilAlerte"
          min={0}
          max={100000}
          defaultValue={seuil}
          disabled={enCours}
          aria-label={`Seuil d'alerte : ${nom}`}
          className="h-11 w-16 rounded-md border border-border bg-surface px-2 text-center text-sm text-fg outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
          onBlur={(e) => {
            if (Number(e.currentTarget.value) === seuil) return;
            const donnees = new FormData();
            donnees.set("seuilAlerte", e.currentTarget.value);
            demarrer(() => changerSeuil(id, donnees));
          }}
        />
      </label>
      {confirmer ? (
        <span className="flex items-center gap-2">
          <Button type="button" variant="danger" size="sm" disabled={enCours} onClick={() => demarrer(() => supprimerArticle(id))}>
            Supprimer
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setConfirmer(false)}>
            Non
          </Button>
        </span>
      ) : (
        <button type="button" className="flex h-11 w-11 items-center justify-center rounded-md text-fg-muted hover:bg-bg-subtle hover:text-danger" onClick={() => setConfirmer(true)} aria-label={`Supprimer : ${nom}`}>
          <Trash2 aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Ajout d'un article. */
export function FormulaireArticle({ logements }: { logements: { id: string; nom: string }[] }) {
  const [etat, action, enCours] = useActionState(ajouterArticle, initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="article-nom">Article</Label>
          <Input id="article-nom" name="nom" required maxLength={80} placeholder="Ex. Draps 2 personnes" disabled={enCours} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="article-categorie">Catégorie</Label>
          <NativeSelect id="article-categorie" name="categorie" defaultValue="linge" disabled={enCours}>
            {Object.entries(CATEGORIES_STOCK).map(([cle, libelle]) => (
              <option key={cle} value={cle}>
                {libelle}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="article-logement">Où</Label>
          <NativeSelect id="article-logement" name="logementId" defaultValue="" disabled={enCours}>
            <option value="">Réserve commune</option>
            {logements.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="article-quantite">Quantité</Label>
            <Input id="article-quantite" name="quantite" type="number" min={0} max={100000} defaultValue={0} disabled={enCours} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="article-seuil">Alerte à</Label>
            <Input id="article-seuil" name="seuilAlerte" type="number" min={0} max={100000} defaultValue={0} disabled={enCours} />
          </div>
        </div>
      </div>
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
        {enCours ? "Enregistrement…" : "Ajouter l'article"}
      </Button>
    </form>
  );
}
