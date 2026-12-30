import { describe, expect, it } from "vitest";
import { ecrireCalendrier, lireCalendrier, lireEvenements, plateformeDuLien } from "./ical";

const AIRBNB = [
  "BEGIN:VCALENDAR",
  "PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 1.0//EN",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20260605",
  "DTSTART;VALUE=DATE:20260601",
  "UID:1418fb94e984-abc@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/de",
  " tails/HMABCDEFGH\\nPhone Number (Last 4 Digits): 1234",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20260612",
  "DTSTART;VALUE=DATE:20260610",
  "UID:7f662ec65913-def@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

const BOOKING = [
  "BEGIN:VCALENDAR",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20260620",
  "DTEND;VALUE=DATE:20260623",
  "UID:e1c4b2@booking.com",
  "SUMMARY:CLOSED - Not available",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\n");

describe("lireCalendrier", () => {
  it("lit un séjour et des dates fermées Airbnb, le départ étant le jour libre", () => {
    expect(lireCalendrier(AIRBNB, "airbnb")).toEqual([
      { identifiantExterne: "1418fb94e984-abc@airbnb.com", type: "reservation", dateArrivee: "2026-06-01", dateDepart: "2026-06-05" },
      { identifiantExterne: "7f662ec65913-def@airbnb.com", type: "blocage", dateArrivee: "2026-06-10", dateDepart: "2026-06-12" },
    ]);
  });

  it("compte tout événement Booking comme une réservation (le fichier ne distingue pas)", () => {
    expect(lireCalendrier(BOOKING, "booking")).toEqual([
      { identifiantExterne: "e1c4b2@booking.com", type: "reservation", dateArrivee: "2026-06-20", dateDepart: "2026-06-23" },
    ]);
  });

  it("garde une seule fois un identifiant répété", () => {
    const double = BOOKING.replace("END:VCALENDAR", "BEGIN:VEVENT\nDTSTART:20260620\nDTEND:20260623\nUID:e1c4b2@booking.com\nEND:VEVENT\nEND:VCALENDAR");
    expect(lireCalendrier(double, "booking")).toHaveLength(1);
  });

  it("renvoie une liste vide pour un texte qui n'est pas un calendrier", () => {
    expect(lireCalendrier("<html>Connexion requise</html>", "airbnb")).toEqual([]);
    expect(lireCalendrier("", "booking")).toEqual([]);
  });
});

describe("lireEvenements", () => {
  it("accepte les dates avec heure et donne un jour à un événement sans fin", () => {
    const texte = "BEGIN:VEVENT\nDTSTART;TZID=Europe/Paris:20260701T160000\nDTEND:20260703T100000Z\nUID:a\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20260710\nEND:VEVENT";
    expect(lireEvenements(texte)).toEqual([
      { uid: "a", resume: "", debut: "2026-07-01", fin: "2026-07-03" },
      { uid: "2026-07-10_2026-07-11", resume: "", debut: "2026-07-10", fin: "2026-07-11" },
    ]);
  });

  it("ignore un événement sans date de début", () => {
    expect(lireEvenements("BEGIN:VEVENT\nUID:x\nSUMMARY:Reserved\nEND:VEVENT")).toEqual([]);
  });
});

describe("plateformeDuLien", () => {
  it("reconnaît les liens Airbnb et Booking", () => {
    expect(plateformeDuLien("https://www.airbnb.fr/calendar/ical/123.ics?s=abc")).toBe("airbnb");
    expect(plateformeDuLien("https://www.airbnb.com/calendar/ical/123.ics?s=abc")).toBe("airbnb");
    expect(plateformeDuLien("https://www.airbnb.co.uk/calendar/ical/123.ics")).toBe("airbnb");
    // Un domaine qui ressemble à Airbnb sans lui appartenir est refusé.
    expect(plateformeDuLien("https://www.airbnb.xyz/calendar/ical/123.ics")).toBeNull();
    expect(plateformeDuLien("https://airbnb.com.exemple.fr/calendar/ical/123.ics")).toBeNull();
    expect(plateformeDuLien(" https://admin.booking.com/hotel/hoteladmin/ical.html?t=abc ")).toBe("booking");
    expect(plateformeDuLien("https://ical.booking.com/v1/export?t=abc")).toBe("booking");
  });

  it("refuse tout ce qui pourrait diriger le serveur ailleurs", () => {
    for (const lien of [
      "http://www.airbnb.fr/calendar/ical/1.ics",
      "https://airbnb.fr.exemple.com/calendar.ics",
      "https://exemple.com/airbnb.fr/calendar.ics",
      "https://faux-booking.com/ical",
      "https://localhost/ical",
      "https://169.254.169.254/latest/meta-data",
      "https://www.airbnb.fr:8443/calendar.ics",
      "https://utilisateur:motdepasse@www.airbnb.fr/calendar.ics",
      "webcal://www.airbnb.fr/calendar.ics",
      "pas une adresse",
      "",
    ]) {
      expect(plateformeDuLien(lien), lien).toBeNull();
    }
  });
});

describe("ecrireCalendrier", () => {
  const texte = ecrireCalendrier(
    [
      { id: "a1", dateArrivee: "2026-06-01", dateDepart: "2026-06-05", type: "reservation" },
      { id: "b2", dateArrivee: "2026-06-10", dateDepart: "2026-06-12", type: "blocage" },
    ],
    "Studio; rue, Exemple",
    "20260530T080000Z",
  );

  it("publie des dates seulement, au format attendu par les plateformes", () => {
    expect(texte.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(texte.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(texte).toContain("UID:a1@conciergerie-ft");
    expect(texte).toContain("DTSTART;VALUE=DATE:20260601");
    expect(texte).toContain("DTEND;VALUE=DATE:20260605");
    expect(texte).toContain("SUMMARY:Fermé (Conciergerie F&T)");
    expect(texte).toContain("X-WR-CALNAME:Studio\\; rue\\, Exemple");
  });

  it("se relit par notre propre lecteur, avec les mêmes dates", () => {
    expect(lireEvenements(texte).map((e) => [e.debut, e.fin])).toEqual([
      ["2026-06-01", "2026-06-05"],
      ["2026-06-10", "2026-06-12"],
    ]);
  });

  it("reste un calendrier valide sans aucun séjour", () => {
    expect(lireEvenements(ecrireCalendrier([], "Vide", "20260530T080000Z"))).toEqual([]);
  });
});
