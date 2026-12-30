"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { PHOTOS_MAX_PAR_ENVOI } from "@/lib/photos";

const COTE_MAX = 1600;
const QUALITE = 0.8;

/**
 * Réduit une photo dans le navigateur (1 600 px de côté au plus, JPEG) : une
 * photo de téléphone pèse plusieurs méga-octets, et l'hébergeur refuse un envoi
 * de plus de 4,5 Mo. Si le navigateur ne sait pas lire l'image, elle part telle
 * quelle et c'est le serveur qui tranche.
 */
async function reduire(fichier: File): Promise<File> {
  try {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * echelle);
    toile.height = Math.round(image.height * echelle);
    toile.getContext("2d")?.drawImage(image, 0, 0, toile.width, toile.height);
    image.close();
    const blob = await new Promise<Blob | null>((resoudre) => toile.toBlob(resoudre, "image/jpeg", QUALITE));
    if (!blob) return fichier;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return fichier;
  }
}

/**
 * Champ « photos » d'un formulaire : choix (ou prise de vue sur téléphone),
 * réduction, aperçu, retrait. Les photos réduites sont remises dans le champ
 * lui-même : le formulaire les envoie ensuite comme n'importe quel champ.
 */
export function ChampPhotos({ id, libelle, aide, disabled }: { id: string; libelle: string; aide?: string; disabled?: boolean }) {
  const champ = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<{ fichier: File; apercu: string }[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  // Libère les aperçus quand le composant disparaît.
  const aLiberer = useRef<string[]>([]);
  useEffect(() => () => aLiberer.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function remettreDansLeChamp(liste: { fichier: File }[]) {
    if (!champ.current) return;
    const transfert = new DataTransfer();
    liste.forEach((p) => transfert.items.add(p.fichier));
    champ.current.files = transfert.files;
  }

  async function ajouter(choisies: FileList | null) {
    if (!choisies || choisies.length === 0) return;
    setEnCours(true);
    setMessage(null);
    const place = PHOTOS_MAX_PAR_ENVOI - photos.length;
    const retenues = [...choisies].slice(0, Math.max(0, place));
    if (choisies.length > retenues.length) setMessage(`Pas plus de ${PHOTOS_MAX_PAR_ENVOI} photos à la fois.`);
    const reduites = await Promise.all(retenues.map(reduire));
    const nouvelles = reduites.map((fichier) => {
      const apercu = URL.createObjectURL(fichier);
      aLiberer.current.push(apercu);
      return { fichier, apercu };
    });
    const liste = [...photos, ...nouvelles];
    setPhotos(liste);
    remettreDansLeChamp(liste);
    setEnCours(false);
  }

  function retirer(index: number) {
    const liste = photos.filter((_, i) => i !== index);
    setPhotos(liste);
    remettreDansLeChamp(liste);
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-fg">{libelle}</span>
      <label
        htmlFor={id}
        className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border px-4 text-sm text-fg transition-colors hover:border-accent hover:bg-accent/5 has-focus-visible:outline-2 has-focus-visible:outline-accent has-disabled:cursor-not-allowed has-disabled:opacity-50"
      >
        <Camera aria-hidden="true" className="h-4 w-4 text-accent" />
        {enCours ? "Préparation des photos…" : photos.length > 0 ? "Ajouter d'autres photos" : "Choisir ou prendre des photos"}
        {/* Le champ garde les fichiers : il reste dans la page, simplement invisible. */}
        <input
          ref={champ}
          id={id}
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled || enCours}
          className="sr-only"
          onChange={(e) => {
            // Le champ ne contient que le dernier choix : on le fusionne avec les photos déjà retenues.
            void ajouter(e.currentTarget.files);
          }}
        />
      </label>
      {aide && <p className="text-xs text-fg-muted">{aide}</p>}
      {message && (
        <p role="alert" className="text-xs text-warning">
          {message}
        </p>
      )}
      {photos.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {photos.map((photo, i) => (
            <li key={photo.apercu} className="relative aspect-square overflow-hidden rounded-md border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:), rien à optimiser */}
              <img src={photo.apercu} alt={`Photo ${i + 1} à envoyer`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => retirer(i)}
                aria-label={`Retirer la photo ${i + 1}`}
                className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
