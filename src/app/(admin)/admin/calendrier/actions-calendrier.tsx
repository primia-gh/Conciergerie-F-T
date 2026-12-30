"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useCleFormulaire } from "@/hooks/cle-formulaire";
import { LIBELLE_CAUTION, STATUTS_CAUTION } from "@/lib/sejour";
import { envoyerSansVider } from "@/hooks/envoyer-sans-vider";
import {
  ajouterSource,
  annulerReservationDirecte,
  completerSejour,
  creerLienPublie,
  creerReservationDirecte,
  retirerSource,
  synchroniserMaintenant,
  type EtatFormulaire,
  noterCaution,
  renouvelerLienSejour,
} from "@/server/gestion/calendrier";

const initial: EtatFormulaire = { error: null };
type Logement = { id: string; nom: string };

function Message({ etat }: { etat: EtatFormulaire }) {
  if (etat.error) {
    return (
      <p
        role="alert"
        className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
      >
        {etat.error}
      </p>
    );
  }
  if (etat.success) {
    return (
      <p
        role="status"
        className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm text-success"
      >
        {etat.success}
      </p>
    );
  }
  return null;
}

/**
 * Bouton « Synchroniser ». La page relit aussi les calendriers toute seule à
 * l'ouverture quand la dernière lecture date de plus d'une demi-heure : la
 * tâche planifiée ne passe qu'une fois par jour.
 */
const DEMI_HEURE_MS = 30 * 60 * 1000;

export function BoutonSynchroniser({
  derniereLecture,
}: {
  derniereLecture: number | null;
}) {
  const [etat, setEtat] = useState<EtatFormulaire>(initial);
  const [enCours, demarrer] = useTransition();
  const dejaLance = useRef(false);

  const lancer = () =>
    demarrer(async () => setEtat(await synchroniserMaintenant()));

  useEffect(() => {
    const perime =
      derniereLecture !== null && Date.now() - derniereLecture > DEMI_HEURE_MS;
    if (perime && !dejaLance.current) {
      dejaLance.current = true;
      demarrer(async () => setEtat(await synchroniserMaintenant()));
    }
  }, [derniereLecture]);

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button
        type="button"
        variant="secondary"
        onClick={lancer}
        disabled={enCours}
        aria-busy={enCours}
      >
        <RefreshCw
          aria-hidden="true"
          className={`h-4 w-4 ${enCours ? "animate-spin motion-reduce:animate-none" : ""}`}
        />
        {enCours ? "Lecture en cours…" : "Synchroniser"}
      </Button>
      <Message etat={etat} />
    </div>
  );
}

/** Saisie d'une réservation directe ou de dates fermées. */
export function FormulaireReservation({
  logements,
  aujourdhui,
}: {
  logements: Logement[];
  aujourdhui: string;
}) {
  const [etat, action, enCours] = useActionState(
    creerReservationDirecte,
    initial,
  );
  const cleFormulaire = useCleFormulaire(etat);
  const [type, setType] = useState<"reservation" | "blocage">("reservation");

  return (
    <form
      key={cleFormulaire}
      onSubmit={envoyerSansVider(action)}
      className="flex flex-col gap-4"
    >
      <fieldset className="flex flex-wrap gap-2" disabled={enCours}>
        <legend className="sr-only">Nature</legend>
        {(
          [
            ["reservation", "Un séjour"],
            ["blocage", "Des dates fermées"],
          ] as const
        ).map(([valeur, libelle]) => (
          <label
            key={valeur}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-4 text-sm has-checked:border-accent has-checked:bg-accent/10"
          >
            <input
              type="radio"
              name="type"
              value={valeur}
              checked={type === valeur}
              onChange={() => setType(valeur)}
              className="accent-[var(--color-accent)]"
            />
            {libelle}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="resa-logement">Logement</Label>
        <NativeSelect
          id="resa-logement"
          name="logementId"
          required
          defaultValue=""
          disabled={enCours}
        >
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="resa-arrivee">
            {type === "blocage" ? "Du" : "Arrivée"}
          </Label>
          <Input
            id="resa-arrivee"
            name="dateArrivee"
            type="date"
            required
            min={aujourdhui.slice(0, 4) + "-01-01"}
            disabled={enCours}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="resa-depart">
            {type === "blocage" ? "Au (jour de réouverture)" : "Départ"}
          </Label>
          <Input
            id="resa-depart"
            name="dateDepart"
            type="date"
            required
            disabled={enCours}
          />
        </div>
      </div>
      {type === "reservation" && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="resa-nom">Nom du voyageur</Label>
            <Input
              id="resa-nom"
              name="nomVoyageur"
              required
              maxLength={120}
              autoComplete="off"
              disabled={enCours}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="resa-personnes">
                Nombre de personnes (facultatif)
              </Label>
              <Input
                id="resa-personnes"
                name="nombrePersonnes"
                type="number"
                min={1}
                max={50}
                disabled={enCours}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="resa-montant">
                Montant du séjour, en € (facultatif)
              </Label>
              <Input
                id="resa-montant"
                name="montant"
                inputMode="decimal"
                pattern="[0-9]+([.,][0-9]{1,2})?"
                disabled={enCours}
              />
            </div>
          </div>
        </>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="resa-note">Note (facultatif)</Label>
        <Input id="resa-note" name="note" maxLength={500} disabled={enCours} />
      </div>
      <Message etat={etat} />
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours
          ? "Enregistrement…"
          : type === "blocage"
            ? "Fermer ces dates"
            : "Enregistrer le séjour"}
      </Button>
    </form>
  );
}

/** Ajout du lien de calendrier d'une annonce. */
export function FormulaireSource({ logements }: { logements: Logement[] }) {
  const [etat, action, enCours] = useActionState(ajouterSource, initial);
  const cleFormulaire = useCleFormulaire(etat);

  return (
    <form
      key={cleFormulaire}
      onSubmit={envoyerSansVider(action)}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="source-logement">Logement</Label>
        <NativeSelect
          id="source-logement"
          name="logementId"
          required
          defaultValue=""
          disabled={enCours}
        >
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
        <Label htmlFor="source-url">
          Lien d&apos;export du calendrier (Airbnb ou Booking)
        </Label>
        <Input
          id="source-url"
          name="url"
          type="url"
          required
          maxLength={2000}
          placeholder="https://www.airbnb.fr/calendar/ical/…"
          autoComplete="off"
          disabled={enCours}
        />
      </div>
      <Message etat={etat} />
      <Button type="submit" disabled={enCours} className="self-start">
        {enCours ? "Lecture du calendrier…" : "Ajouter ce lien"}
      </Button>
    </form>
  );
}

/** Action à confirmer en deux clics (retirer un lien, annuler un séjour direct). */
function BoutonConfirme({
  libelle,
  confirmation,
  action,
}: {
  libelle: string;
  confirmation: string;
  action: () => Promise<void>;
}) {
  const [demande, setDemande] = useState(false);
  const [enCours, demarrer] = useTransition();

  if (!demande) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setDemande(true)}
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
        {libelle}
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="danger"
        size="sm"
        disabled={enCours}
        onClick={() => demarrer(action)}
      >
        {enCours ? "…" : confirmation}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={enCours}
        onClick={() => setDemande(false)}
      >
        Non
      </Button>
    </span>
  );
}

export function BoutonRetirerSource({ id }: { id: string }) {
  return (
    <BoutonConfirme
      libelle="Retirer"
      confirmation="Oui, retirer (ses séjours à venir seront annulés)"
      action={() => retirerSource(id)}
    />
  );
}

export function BoutonAnnulerSejour({
  id,
  blocage,
}: {
  id: string;
  blocage: boolean;
}) {
  return (
    <BoutonConfirme
      libelle={blocage ? "Rouvrir ces dates" : "Annuler ce séjour"}
      confirmation={blocage ? "Oui, rouvrir" : "Oui, annuler"}
      action={() => annulerReservationDirecte(id)}
    />
  );
}

/** Voyageur, personnes, montant et note d'un séjour : ce que les liens de calendrier ne donnent pas. */
export function FormulaireSejour({
  id,
  nomVoyageur,
  nombrePersonnes,
  montant,
  note,
}: {
  id: string;
  nomVoyageur: string | null;
  nombrePersonnes: number | null;
  montant: number | null;
  note: string | null;
}) {
  const [etat, action, enCours] = useActionState(
    completerSejour.bind(null, id),
    initial,
  );
  return (
    <form onSubmit={envoyerSansVider(action)} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <Label htmlFor="sejour-nom">Nom du voyageur</Label>
          <Input
            id="sejour-nom"
            name="nomVoyageur"
            maxLength={120}
            autoComplete="off"
            defaultValue={nomVoyageur ?? ""}
            disabled={enCours}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sejour-personnes">Personnes</Label>
          <Input
            id="sejour-personnes"
            name="nombrePersonnes"
            type="number"
            min={1}
            max={50}
            defaultValue={nombrePersonnes ?? ""}
            disabled={enCours}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sejour-montant">Montant du séjour, en €</Label>
          <Input
            id="sejour-montant"
            name="montant"
            inputMode="decimal"
            defaultValue={montant ?? ""}
            disabled={enCours}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sejour-note">Note</Label>
        <Input
          id="sejour-note"
          name="note"
          maxLength={500}
          defaultValue={note ?? ""}
          disabled={enCours}
        />
      </div>
      <Message etat={etat} />
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        disabled={enCours}
        className="self-start"
      >
        {enCours ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}

/** Crée le lien publié d'un logement, ou le remplace (deux clics : l'ancien lien cesse de fonctionner). */
export function BoutonLienPublie({
  logementId,
  existe,
}: {
  logementId: string;
  existe: boolean;
}) {
  const [enCours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);
  if (!existe) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={enCours}
        onClick={() => demarrer(() => creerLienPublie(logementId))}
      >
        {enCours ? "Création…" : "Créer le lien"}
      </Button>
    );
  }
  return demande ? (
    <span className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="danger"
        size="sm"
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            await creerLienPublie(logementId);
            setDemande(false);
          })
        }
      >
        {enCours ? "…" : "Oui, remplacer le lien"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={enCours}
        onClick={() => setDemande(false)}
      >
        Non
      </Button>
    </span>
  ) : (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => setDemande(true)}
    >
      Renouveler
    </Button>
  );
}

/** Suivi de la caution d'un séjour, noté à la main : enregistré dès qu'on change la liste. */
export function ChoixCaution({ id, statut }: { id: string; statut: string | null }) {
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`caution-${id}`}>Caution</Label>
      <NativeSelect id={`caution-${id}`} defaultValue={statut ?? ""} disabled={enCours} onChange={(e) => demarrer(() => noterCaution(id, e.target.value))}>
        <option value="">Pas de suivi</option>
        {STATUTS_CAUTION.map((s) => (
          <option key={s} value={s}>
            {LIBELLE_CAUTION[s]}
          </option>
        ))}
      </NativeSelect>
      <p className="text-xs text-fg-muted">
        Si le logement prévoit une caution, le voyageur ne voit l&apos;adresse et le livret qu&apos;une fois la caution notée « Reçue ».
      </p>
    </div>
  );
}

/** Renouvelle le lien de la page de séjour, en deux clics : l'ancien lien cesse aussitôt de fonctionner. */
export function BoutonRenouvelerSejour({ id }: { id: string }) {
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
            await renouvelerLienSejour(id);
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
