"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChampPhotos } from "@/components/gestion/champ-photos";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import { ajouterPhotosLogement, modifierLogement, renouvelerLien, type EtatFormulaire } from "@/server/gestion/logements";

export type GestionLogement = {
  heureArrivee: string | null;
  heureDepart: string | null;
  dureeMenage: number | null;
  sejourMinimum: number | null;
  prixNuitBase: number | null;
  prixNuitHauteSaison: number | null;
  fraisMenage: number | null;
  caution: number | null;
  annonceAirbnbUrl: string | null;
  annonceBookingUrl: string | null;
  /** Check-list de fin de ménage, une ligne par point. */
  checklistMenage: string | null;
  photosMenageMin: number;
};

const initial: EtatFormulaire = { error: null };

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

function Champ({ id, libelle, ...props }: { id: string; libelle: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <Input id={id} name={id} {...props} />
    </div>
  );
}

/** Informations pratiques, tarifs de référence et liens des annonces. */
export function FormulaireLogement({
  logementId,
  nom,
  adresse,
  capacite,
  gestion: g,
}: {
  logementId: string;
  nom: string;
  adresse: string;
  capacite: number | null;
  gestion: GestionLogement;
}) {
  const [etat, action, enCours] = useActionState(modifierLogement.bind(null, logementId), initial);
  const v = (n: number | string | null) => n ?? "";

  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-6">
      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Le logement</legend>
        <Champ id="nom" libelle="Nom" required maxLength={100} defaultValue={nom} />
        <Champ id="capacite" libelle="Capacité, en personnes" type="number" min={1} max={50} defaultValue={v(capacite)} />
        <div className="sm:col-span-2">
          <Champ id="adresse" libelle="Adresse" required maxLength={200} defaultValue={adresse} />
        </div>
        <Champ id="heureArrivee" libelle="Arrivée à partir de" type="time" defaultValue={v(g.heureArrivee)} />
        <Champ id="heureDepart" libelle="Départ avant" type="time" defaultValue={v(g.heureDepart)} />
        <Champ id="dureeMenage" libelle="Durée du ménage, en minutes" type="number" min={15} max={600} step={5} defaultValue={v(g.dureeMenage)} />
        <Champ id="sejourMinimum" libelle="Séjour minimum, en nuits" type="number" min={1} max={365} defaultValue={v(g.sejourMinimum)} />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Tarifs de référence, en €</legend>
        <Champ id="prixNuitBase" libelle="Nuit, basse saison" inputMode="decimal" defaultValue={v(g.prixNuitBase)} />
        <Champ id="prixNuitHauteSaison" libelle="Nuit, haute saison" inputMode="decimal" defaultValue={v(g.prixNuitHauteSaison)} />
        <Champ id="fraisMenage" libelle="Frais de ménage facturés au voyageur" inputMode="decimal" defaultValue={v(g.fraisMenage)} />
        <Champ id="caution" libelle="Caution" inputMode="decimal" defaultValue={v(g.caution)} />
      </fieldset>

      <fieldset className="grid gap-4" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Fin de ménage</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="checklistMenage">Check-list, un point par ligne</Label>
          <Textarea id="checklistMenage" name="checklistMenage" rows={6} maxLength={3000} defaultValue={g.checklistMenage ?? ""} placeholder={"Draps changés\nPoubelles sorties\nFenêtres fermées"} />
          <p className="text-xs text-fg-muted">Le prestataire doit cocher chaque point pour terminer un ménage dans ce logement. Laissez vide pour ne rien exiger.</p>
        </div>
        <Champ id="photosMenageMin" libelle="Photos exigées en fin de ménage (0 à 8)" type="number" min={0} max={8} defaultValue={String(g.photosMenageMin)} />
      </fieldset>

      <fieldset className="grid gap-4" disabled={enCours}>
        <legend className="mb-3 text-xs font-medium tracking-[0.2em] text-fg-muted uppercase">Annonces</legend>
        <Champ id="annonceAirbnbUrl" libelle="Lien de l'annonce Airbnb" type="url" maxLength={500} placeholder="https://www.airbnb.fr/rooms/…" defaultValue={v(g.annonceAirbnbUrl)} />
        <Champ id="annonceBookingUrl" libelle="Lien de l'annonce Booking" type="url" maxLength={500} placeholder="https://www.booking.com/hotel/…" defaultValue={v(g.annonceBookingUrl)} />
      </fieldset>

      <Message etat={etat} />
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

/** Ajout de photos au logement. */
export function FormulairePhotosLogement({ logementId }: { logementId: string }) {
  const [etat, action, enCours] = useActionState(ajouterPhotosLogement.bind(null, logementId), initial);
  const cleFormulaire = useCleFormulaire(etat);
  return (
    <form key={cleFormulaire} onSubmit={envoyerSansVider(action)} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
      <ChampPhotos id={`photos-${logementId}`} libelle="Ajouter des photos" aide="JPEG, PNG ou WebP. Elles sont réduites avant l'envoi." disabled={enCours} />
      <Message etat={etat} />
      <Button type="submit" variant="secondary" disabled={enCours} className="self-start">
        {enCours ? "Envoi…" : "Envoyer les photos"}
      </Button>
    </form>
  );
}

/**
 * Change la clé d'un lien envoyé (guide du voyageur, page du propriétaire).
 * L'ancien lien cesse aussitôt de fonctionner : en deux clics, pour éviter un geste involontaire.
 */
export function BoutonRenouvelerLien({ cible, id }: { cible: "guide" | "proprietaire"; id: string }) {
  const [enCours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);
  if (!demande) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setDemande(true)}>
        Renouveler le lien
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            await renouvelerLien(cible, id);
            setDemande(false);
          })
        }
      >
        {enCours ? "Renouvellement…" : "Oui, couper l'ancien lien"}
      </Button>
      <Button type="button" variant="ghost" size="sm" disabled={enCours} onClick={() => setDemande(false)}>
        Annuler
      </Button>
    </span>
  );
}
