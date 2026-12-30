"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { supprimerPhoto } from "@/server/gestion/logements";

export type PhotoGalerie = { id: string; url: string; legende: string | null };

/**
 * Vignettes des photos enregistrées. Un clic ouvre la photo en grand dans un
 * nouvel onglet ; `supprimable` ajoute le retrait (espace du Gérant seulement :
 * l'action vérifie elle-même le rôle).
 */
export function Galerie({
  photos,
  description,
  supprimable,
  className = "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6",
}: {
  photos: PhotoGalerie[];
  /** Ce que montrent les photos, pour les lecteurs d'écran (« Photo du logement »). */
  description: string;
  /** Page à rafraîchir après un retrait. */
  supprimable?: string;
  className?: string;
}) {
  const [enCours, demarrer] = useTransition();
  if (photos.length === 0) return null;

  return (
    <ul className={className}>
      {photos.map((photo, i) => (
        <li key={photo.id} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-bg-subtle">
          <a href={photo.url} target="_blank" rel="noopener noreferrer" className="block h-full w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
            {/* eslint-disable-next-line @next/next/no-img-element -- adresse signée du dépôt privé, valable une heure : pas de cache d'optimisation */}
            <img src={photo.url} alt={photo.legende ?? `${description} ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
          </a>
          {supprimable && (
            <button
              type="button"
              disabled={enCours}
              onClick={() => demarrer(() => supprimerPhoto(photo.id, supprimable))}
              aria-label={`Supprimer : ${photo.legende ?? `${description} ${i + 1}`}`}
              className="absolute top-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-danger focus-visible:opacity-100 disabled:opacity-40 pointer-coarse:opacity-100"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
