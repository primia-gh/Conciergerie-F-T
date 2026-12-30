import { useState } from "react";

/**
 * Clé à poser sur un <form> pour qu'il se vide après CHAQUE envoi réussi.
 * (Utiliser le message de succès comme clé ne suffit pas : deux succès de suite
 * portent le même message, et le formulaire gardait la saisie du premier.)
 * La clé change chaque fois qu'un nouvel état de succès arrive.
 */
export function useCleFormulaire(etat: { success?: string }): number {
  const [cle, setCle] = useState(0);
  const [vu, setVu] = useState(etat);
  // Dérivation d'état pendant le rendu, comme le recommande React : pas d'effet.
  if (etat !== vu) {
    setVu(etat);
    if (etat.success) setCle((c) => c + 1);
  }
  return cle;
}
