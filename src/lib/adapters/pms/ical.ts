import type { Plateforme, ReservationSource } from "./types";

/**
 * Lecture d'un lien de calendrier iCal d'Airbnb ou de Booking. Ce format ne
 * transporte que des dates occupées : ni nom de voyageur, ni prix. Fonctions
 * pures (aucun accès réseau ni base), donc testables.
 */

type Evenement = { uid: string; resume: string; debut: string; fin: string };

const JOUR = /^(\d{4})(\d{2})(\d{2})/;

function versJour(valeur: string): string | null {
  const m = JOUR.exec(valeur.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function lendemain(jour: string): string {
  const d = new Date(`${jour}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Découpe un fichier iCal en événements. Les lignes repliées (suite commençant par un espace) sont recollées. */
export function lireEvenements(texte: string): Evenement[] {
  const lignes = texte.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const evenements: Evenement[] = [];
  let courant: Partial<Evenement> | null = null;

  for (const ligne of lignes) {
    if (ligne === "BEGIN:VEVENT") {
      courant = {};
      continue;
    }
    if (ligne === "END:VEVENT") {
      if (courant?.debut) {
        // Un événement sans fin dure une journée (norme iCal).
        const fin = courant.fin && courant.fin > courant.debut ? courant.fin : lendemain(courant.debut);
        evenements.push({
          uid: courant.uid || `${courant.debut}_${fin}`,
          resume: courant.resume ?? "",
          debut: courant.debut,
          fin,
        });
      }
      courant = null;
      continue;
    }
    if (!courant) continue;
    const separateur = ligne.indexOf(":");
    if (separateur === -1) continue;
    // « DTSTART;VALUE=DATE:20260601 » : le nom s'arrête au premier « ; ».
    const nom = ligne.slice(0, separateur).split(";")[0].toUpperCase();
    const valeur = ligne.slice(separateur + 1);
    if (nom === "UID") courant.uid = valeur.trim();
    else if (nom === "SUMMARY") courant.resume = valeur.trim();
    else if (nom === "DTSTART") courant.debut = versJour(valeur) ?? undefined;
    else if (nom === "DTEND") courant.fin = versJour(valeur) ?? undefined;
  }
  return evenements;
}

/**
 * Airbnb distingue « Reserved » (un séjour) de « Airbnb (Not available) »
 * (dates fermées). Booking écrit « CLOSED - Not available » dans les deux cas :
 * on ne peut pas savoir, tout est compté comme une réservation.
 */
export function lireCalendrier(texte: string, plateforme: Plateforme): ReservationSource[] {
  const vus = new Set<string>();
  const resultat: ReservationSource[] = [];
  for (const e of lireEvenements(texte)) {
    if (vus.has(e.uid)) continue;
    vus.add(e.uid);
    const ferme = plateforme === "airbnb" && /not available|indisponible|unavailable|blocked/i.test(e.resume);
    resultat.push({
      identifiantExterne: e.uid.slice(0, 300),
      type: ferme ? "blocage" : "reservation",
      dateArrivee: e.debut,
      dateDepart: e.fin,
    });
  }
  return resultat;
}

const HOTES: Record<Plateforme, RegExp> = {
  // Liste fermée des domaines d'Airbnb : « airbnb.xyz » n'en est pas un.
  airbnb: /(^|\.)airbnb\.(com|fr|be|ch|ca|de|es|it|nl|pt|ie|at|lu|co\.uk|com\.au|com\.br|co\.nz|mx|se|dk|no|fi|pl|gr|cz)$/,
  booking: /(^|\.)booking\.com$/,
};

/**
 * N'accepte qu'une adresse https d'Airbnb ou de Booking : le serveur va la
 * lire lui-même, il ne doit jamais pouvoir être dirigé vers une autre machine.
 * Renvoie la plateforme reconnue, ou `null`.
 */
export function plateformeDuLien(lien: string): Plateforme | null {
  let url: URL;
  try {
    url = new URL(lien.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return null;
  const hote = url.hostname.toLowerCase();
  if (HOTES.airbnb.test(hote)) return "airbnb";
  if (HOTES.booking.test(hote)) return "booking";
  return null;
}

/** Texte iCal : les caractères spéciaux sont échappés, les retours à la ligne aussi. */
const echapper = (texte: string) => texte.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (jour: string) => jour.replace(/-/g, "");

export type SejourPublie = { id: string; dateArrivee: string; dateDepart: string; type: string };

/**
 * Calendrier que le site PUBLIE pour un logement, relu par Airbnb et Booking
 * pour fermer les dates. Il ne contient que des dates : aucun nom de voyageur,
 * aucun montant, aucune note. `maintenant` : date d'émission (`AAAAMMJJTHHMMSSZ`).
 */
export function ecrireCalendrier(sejours: SejourPublie[], nomLogement: string, maintenant: string): string {
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Conciergerie F&T//Calendrier des logements//FR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${echapper(nomLogement)}`,
  ];
  for (const s of sejours) {
    lignes.push(
      "BEGIN:VEVENT",
      `UID:${s.id}@conciergerie-ft`,
      `DTSTAMP:${maintenant}`,
      `DTSTART;VALUE=DATE:${compact(s.dateArrivee)}`,
      // Le jour de départ est libre : c'est aussi la convention d'Airbnb et de Booking.
      `DTEND;VALUE=DATE:${compact(s.dateDepart)}`,
      `SUMMARY:${s.type === "blocage" ? "Fermé" : "Réservé"} (Conciergerie F&T)`,
      "END:VEVENT",
    );
  }
  lignes.push("END:VCALENDAR");
  return lignes.join("\r\n") + "\r\n";
}
