import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  FileText,
  KeyRound,
  MapPin,
  Megaphone,
  MessagesSquare,
  Receipt,
  Sofa,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DONNEES_FT, DonneesStructurees } from "@/components/site/donnees-structurees";
import { RecuperationSession } from "@/components/site/recuperation-session";
import { Compteur, Projecteur } from "@/components/ft/animations";
import { PHOTOS_FT } from "@/components/ft/photos";
import { getCurrentProfile } from "@/server/auth/session";
import { dashboardPathForRole } from "@/server/auth/guards";
import { FormulaireEstimation } from "./proprietaires/_components/formulaire-estimation";

const description =
  "Conciergerie F&T gère votre logement en location courte durée dans le Grand Est : annonce, prix, voyageurs, ménage, suivi mensuel. Commission de 20 %, sans engagement. Rappel sous 24 h.";

export const metadata: Metadata = {
  title: { absolute: "Conciergerie F&T — Gestion de locations Airbnb et Booking" },
  description,
  openGraph: { title: "Conciergerie F&T", description, type: "website" },
  alternates: { canonical: "/" },
};

/*
 * Accueil unique du site (« / »), en « Encre & cuivre » (piste D choisie par
 * le Gérant le 2026-12-30). TOUT le contenu vient de la fiche offre F&T
 * validée par le Gérant (voir /proprietaires) : aucun avis, aucun chiffre
 * d'activité, aucun logement réel n'est inventé. Le calendrier est un exemple
 * dessiné (logements fictifs numérotés, marqué « Exemple »). Les photos sont
 * des photos d'ambiance (components/ft/photos.ts).
 */
const CHIFFRES = [
  { valeur: 20, unite: "%", texte: "de commission sur vos revenus locatifs, rien d'autre" },
  { valeur: 24, unite: "h", texte: "pour vous rappeler après votre demande" },
  { valeur: 1, unite: "mois", texte: "de préavis pour arrêter : aucun engagement de durée" },
  { valeur: 7, unite: "services", texte: "inclus, de l'annonce au relevé mensuel" },
];

const SERVICES = [
  { icon: Megaphone, titre: "Annonce", texte: "Création et optimisation de l'annonce sur Airbnb et Booking.", large: true },
  { icon: TrendingUp, titre: "Prix", texte: "Fixation et ajustement des prix selon la saison, la demande et les événements locaux." },
  { icon: MessagesSquare, titre: "Voyageurs", texte: "Communication avec les voyageurs, 24 h/24." },
  { icon: Sparkles, titre: "Ménage", texte: "Coordination du ménage entre chaque séjour." },
  { icon: KeyRound, titre: "Arrivées et départs", texte: "Gestion des arrivées et des départs des voyageurs." },
  { icon: Wrench, titre: "Maintenance", texte: "Suivi de la maintenance du logement." },
  { icon: FileText, titre: "Relevé mensuel", texte: "Relevé mensuel de vos revenus et dépenses." },
];

const OPTIONS = [
  { icon: Camera, texte: "Photographie professionnelle" },
  { icon: Sofa, texte: "Home staging" },
  { icon: Receipt, texte: "Gestion de la taxe de séjour" },
];

const ETAPES = [
  { titre: "Visite et estimation", texte: "Nous visitons votre logement et estimons ses revenus potentiels." },
  { titre: "Mandat de gestion", texte: "Nous signons ensemble le mandat de gestion." },
  { titre: "Préparation", texte: "Nous créons l'annonce et les fiches du logement : accès, équipements, règles." },
  { titre: "Mise en ligne", texte: "Le logement est en ligne, jusqu'à la première réservation." },
  { titre: "Suivi mensuel", texte: "Chaque mois, vous recevez le relevé de vos revenus et dépenses." },
];

const FAQ = [
  {
    q: "Combien coûte la gestion de mon logement ?",
    r: "Une commission de 20 % sur les revenus locatifs. Les options (photographie professionnelle, home staging, gestion de la taxe de séjour) sont sur devis, au cas par cas.",
  },
  { q: "Suis-je engagé sur la durée ?", r: "Non. Le mandat est sans engagement, résiliable à tout moment avec un préavis d'un mois." },
  {
    q: "Quels logements acceptez-vous ?",
    r: "Les appartements et maisons meublés, éligibles à la location courte durée dans leur commune, sans surface minimale imposée.",
  },
  {
    q: "Comment sont fixés les prix ?",
    r: "Ils sont ajustés selon la saison, la demande et les événements locaux, sans jamais dépasser le plafond que vous avez validé.",
  },
  {
    q: "Puis-je récupérer mon logement pour mes vacances ?",
    r: "Oui, sur demande, avec un délai de prévenance : les dates sont alors bloquées dans le calendrier.",
  },
  {
    q: "Où intervenez-vous ?",
    r: "Dans le Grand Est. Une extension à toute la France est prévue, sans date fixée pour l'instant.",
  },
];

/* Calendrier d'exemple : 14 jours, [plateforme, jour de début, nombre de nuits]. */
const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const CALENDRIER: { nom: string; detail: string; sejours: ["airbnb" | "booking", number, number][]; menages: number[] }[] = [
  { nom: "Logement 1", detail: "Studio · 2 voyageurs", sejours: [["airbnb", 0, 4], ["booking", 5, 3], ["airbnb", 9, 5]], menages: [4, 8] },
  { nom: "Logement 2", detail: "Maison · 6 voyageurs", sejours: [["booking", 1, 6], ["airbnb", 8, 4]], menages: [7, 12] },
  { nom: "Logement 3", detail: "Appartement · 4 voyageurs", sejours: [["airbnb", 0, 2], ["airbnb", 3, 5], ["booking", 10, 4]], menages: [2, 8] },
];

const surtitre = "text-xs font-semibold tracking-[0.2em] text-accent uppercase";
const titre = "font-display text-4xl leading-[1.04] font-semibold tracking-[-0.03em] text-balance sm:text-5xl lg:text-[3.5rem]";
const bouton =
  "cu-bouton group inline-flex min-h-14 items-center justify-center gap-3 rounded-xl px-7 font-display text-[1.05rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";
const fleche = "h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none";

/** Délai d'apparition en cascade (voir `.apparition`, `.ft-monte`, `.cu-sejour`). */
const retard = (i: number, pas = 90) => ({ "--d": `${i * pas}ms`, transitionDelay: `${i * pas}ms` }) as React.CSSProperties;

/** Petits dessins abstraits des cartes « Au quotidien » : aucune donnée, aucun chiffre. */
function DessinPrix() {
  return (
    <div aria-hidden="true" className="flex h-24 items-end gap-2">
      {[38, 52, 46, 70, 88, 64, 96, 74, 58, 82].map((h, i) => (
        <span
          key={i}
          className={`cu-barre flex-1 rounded-t-md ${i === 6 ? "bg-accent" : "bg-fg/15"}`}
          style={{ height: `${h}%`, "--d": `${i * -0.35}s` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
function DessinMessages() {
  return (
    <div aria-hidden="true" className="flex h-24 flex-col justify-end gap-2">
      <span className="h-6 w-3/5 rounded-2xl rounded-bl-sm bg-fg/15" />
      <span className="ft-flotte h-6 w-2/5 self-end rounded-2xl rounded-br-sm bg-accent" />
      <span className="h-6 w-1/2 rounded-2xl rounded-bl-sm bg-fg/15" />
    </div>
  );
}
function DessinMenage() {
  return (
    <div aria-hidden="true" className="flex h-24 flex-col justify-end gap-2.5">
      {[70, 55, 62].map((l, i) => (
        <span key={i} className="flex items-center gap-3">
          <span className={`flex h-5 w-5 items-center justify-center rounded-full ${i < 2 ? "bg-accent text-accent-fg" : "ring-1 ring-fg/30"}`}>
            {i < 2 && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          <span className="h-2.5 rounded-full bg-fg/15" style={{ width: `${l}%` }} />
        </span>
      ))}
    </div>
  );
}
function DessinReleve() {
  return (
    <div aria-hidden="true" className="flex h-24 flex-col justify-end gap-2.5">
      {[80, 64, 72].map((l, i) => (
        <span key={i} className="flex items-center justify-between gap-6">
          <span className="h-2.5 rounded-full bg-fg/15" style={{ width: `${l}%` }} />
          <span className={`h-2.5 w-10 shrink-0 rounded-full ${i === 2 ? "bg-accent" : "bg-fg/25"}`} />
        </span>
      ))}
    </div>
  );
}

const QUOTIDIEN = [
  { dessin: DessinPrix, titre: "Des prix qui suivent la demande", texte: "Ajustés selon la saison, la demande et les événements locaux, sans jamais dépasser le plafond que vous avez validé." },
  { dessin: DessinMessages, titre: "Des voyageurs toujours accompagnés", texte: "Communication avec les voyageurs 24 h/24, arrivées et départs gérés." },
  { dessin: DessinMenage, titre: "Un ménage à chaque départ", texte: "Coordination du ménage entre chaque séjour, suivi de la maintenance du logement." },
  { dessin: DessinReleve, titre: "Vos comptes, chaque mois", texte: "Vous recevez le relevé mensuel de vos revenus et dépenses." },
];

export default async function AccueilPage({ searchParams }: PageProps<"/">) {
  // Un utilisateur connecté qui arrive sur "/" (ex. raccourci PWA, voir
  // manifest.ts) va directement à son espace. Exception : ?from=app montre la
  // page malgré tout.
  const params = await searchParams;
  // Filet de sécurité : si Supabase renvoie un lien e-mail vers l'adresse du site
  // (adresse de retour non autorisée dans ses réglages), on le transmet quand même.
  if (typeof params.code === "string") {
    redirect(`/auth/callback?code=${encodeURIComponent(params.code)}`);
  }
  const profile = await getCurrentProfile();
  if (profile && params.from !== "app") {
    redirect(dashboardPathForRole(profile.role));
  }

  return (
    <div className="accueil-cuivre flex flex-1 flex-col">
      <DonneesStructurees donnees={DONNEES_FT} />
      <RecuperationSession />

      {/* ── Ouverture : grande photo, texte, puis le calendrier qui chevauche ── */}
      <section className="relative isolate overflow-clip pt-24 pb-56 sm:pb-64">
        <div className="ft-plan absolute inset-0 -z-20" style={{ "--pl": "140px" } as React.CSSProperties}>
          <Image
            src={PHOTOS_FT.salleAManger.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className="cu-photo object-cover object-[center_60%]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(13,20,17,0.95)_0%,rgba(13,20,17,0.8)_45%,rgba(13,20,17,0.35)_100%)]"
        />
        <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-14 sm:px-6 sm:pt-20">
          <p className="ft-monte flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pr-4 pl-1.5 text-xs font-medium whitespace-nowrap backdrop-blur-md sm:text-sm">
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-brand-fg">Grand Est</span>
            <span className="sm:hidden">Locations Airbnb &amp; Booking</span>
            <span className="hidden sm:inline">Gestion de locations Airbnb &amp; Booking</span>
          </p>
          <h1 className="mt-8 max-w-4xl font-display text-[2.7rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.9rem]">
            <span className="ft-monte block" style={retard(1)}>
              Votre logement géré de bout en bout,
            </span>{" "}
            <em className="ft-monte cu-serif block text-accent lg:text-[5.4rem]" style={retard(3)}>
              sans y passer vos soirées.
            </em>
          </h1>
          <p className="ft-monte mt-7 max-w-xl text-lg leading-relaxed text-fg/80 sm:text-xl" style={retard(5)}>
            Annonce, prix, voyageurs, ménage, suivi des revenus : nous nous occupons de tout, vous suivez vos
            résultats chaque mois.
          </p>
          <div className="ft-monte mt-9 flex flex-col gap-3 sm:flex-row" style={retard(6)}>
            <a href="#estimation" className={bouton}>
              Estimer mes revenus
              <ArrowRight aria-hidden="true" className={fleche} />
            </a>
            <a
              href="#deroule"
              className="cu-bouton-verre inline-flex min-h-14 items-center justify-center rounded-xl px-7 font-display text-[1.05rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              Voir comment ça marche
            </a>
          </div>
          <ul className="ft-monte mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-fg/75" style={retard(7)}>
            {["Commission de 20 %", "Sans engagement", "Rappel sous 24 h"].map((texte) => (
              <li key={texte} className="flex items-center gap-2">
                <Check aria-hidden="true" className="h-4 w-4 text-accent" strokeWidth={2.5} />
                {texte}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="theme-cuivre-clair">
        {/* ── Calendrier d'exemple ── */}
        <section aria-labelledby="titre-calendrier" className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="apparition cu-tableau relative -mt-44 overflow-hidden rounded-3xl border border-border bg-surface sm:-mt-52">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-4 sm:px-7">
              <h2 id="titre-calendrier" className="flex items-center gap-3 font-display text-lg font-semibold tracking-tight">
                Tous vos séjours sur un seul calendrier
                <span className="rounded-full bg-bg-subtle px-2.5 py-1 font-sans text-xs font-medium text-fg-muted">Exemple</span>
              </h2>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-fg-muted">
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] bg-brand" />
                  Airbnb
                </li>
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] bg-fg" />
                  Booking
                </li>
                <li className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#1f5c45]" />
                  Ménage planifié
                </li>
              </ul>
            </div>
            {/* Dessin décoratif : décrit par le titre et la légende, masqué aux lecteurs d'écran. */}
            <div aria-hidden="true" className="overflow-x-auto">
              <div className="grid min-w-[46rem] grid-cols-[11rem_1fr] text-sm sm:grid-cols-[13.5rem_1fr]">
                <div className="flex h-10 items-center border-r border-b border-border bg-bg-subtle px-5 font-semibold sm:px-7">Juin</div>
                <div className="grid grid-cols-14 border-b border-border bg-bg-subtle">
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={i} className="flex items-center justify-center gap-1 border-r border-border text-xs text-fg-muted last:border-r-0">
                      {JOURS[i % 7]} <b className="font-semibold text-fg">{i + 2}</b>
                    </span>
                  ))}
                </div>
                {CALENDRIER.map((bien, ligne) => (
                  <div key={bien.nom} className="contents">
                    <div className="flex h-[3.6rem] flex-col justify-center border-r border-b border-border px-5 font-display font-semibold sm:px-7">
                      {bien.nom}
                      <span className="font-sans text-xs font-normal text-fg-muted">{bien.detail}</span>
                    </div>
                    <div className="relative grid grid-cols-14 border-b border-border">
                      {Array.from({ length: 14 }, (_, i) => (
                        <span key={i} className="border-r border-border last:border-r-0" />
                      ))}
                      {bien.sejours.map(([plateforme, debut, nuits], i) => (
                        <span
                          key={i}
                          className={`cu-sejour absolute top-[0.7rem] flex h-9 items-center rounded-[0.6rem] px-3 font-display text-[0.8rem] font-semibold whitespace-nowrap text-white ${plateforme === "airbnb" ? "bg-brand" : "bg-fg"}`}
                          style={{
                            left: `calc(${(debut / 14) * 100}% + 5px)`,
                            width: `calc(${(nuits / 14) * 100}% - 10px)`,
                            "--d": `${(ligne * 2 + i) * 110}ms`,
                          } as React.CSSProperties}
                        >
                          {nuits > 2 ? `Séjour · ${nuits} nuits` : `${nuits} nuits`}
                        </span>
                      ))}
                      {bien.menages.map((jour, i) => (
                        <span
                          key={jour}
                          className="cu-menage absolute top-[0.95rem] flex h-7 w-7 items-center justify-center rounded-full bg-[#1f5c45] text-white ring-4 ring-surface"
                          style={{ left: `calc(${(jour / 14) * 100}% - 14px)`, "--d": `${(ligne * 2 + i) * 110}ms` } as React.CSSProperties}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="apparition mt-5 max-w-2xl text-fg-muted">
            Vos réservations Airbnb et Booking au même endroit, et un ménage coordonné entre chaque séjour.
          </p>
        </section>

        {/* ── L'offre en chiffres (fiche offre validée) ── */}
        <section className="mx-auto w-full max-w-6xl px-4 pt-16 pb-24 sm:px-6 sm:pt-20 sm:pb-28">
          <dl className="grid border-t border-border sm:grid-cols-2 lg:grid-cols-4">
            {CHIFFRES.map((chiffre, i) => (
              <div
                key={chiffre.unite}
                className="apparition flex flex-col gap-3 border-b border-border py-8 sm:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0"
                style={retard(i)}
              >
                <dt className="max-w-[16rem] leading-relaxed text-fg-muted">{chiffre.texte}</dt>
                <dd className="order-first flex items-baseline gap-2">
                  <Compteur valeur={chiffre.valeur} className="font-display text-6xl leading-none font-semibold tracking-[-0.04em] tabular-nums sm:text-7xl" />
                  <span className="cu-serif text-4xl text-accent">{chiffre.unite}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── Services inclus ── */}
        <section id="services" className="scroll-mt-6 bg-bg-subtle py-24 sm:py-28">
          <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6">
            <div className="apparition flex max-w-3xl flex-col gap-5">
              <p className={surtitre}>Ce qui est inclus</p>
              <h2 className={titre}>
                Une gestion complète, <em className="cu-serif text-accent">du premier clic au relevé mensuel.</em>
              </h2>
            </div>
            <Projecteur className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((service, i) => (
                <li key={service.titre} className={`apparition ${service.large ? "sm:col-span-2" : ""}`} style={retard(i % 4)}>
                  <div className="cu-carte flex h-full flex-col gap-6 rounded-2xl p-7">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-brand-fg">
                      <service.icon aria-hidden="true" strokeWidth={1.75} className="h-6 w-6" />
                    </span>
                    <div className="flex flex-col gap-2">
                      <h3 className={`font-display font-semibold tracking-tight ${service.large ? "text-3xl" : "text-xl"}`}>{service.titre}</h3>
                      <p className="leading-relaxed text-fg-muted">{service.texte}</p>
                    </div>
                  </div>
                </li>
              ))}
            </Projecteur>
            <div className="apparition flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:gap-8">
              <p className="font-display text-lg font-semibold whitespace-nowrap">En option, sur devis</p>
              <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-8">
                {OPTIONS.map((option) => (
                  <li key={option.texte} className="flex items-center gap-2.5 text-fg-muted">
                    <option.icon aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 text-accent" />
                    {option.texte}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {/* ── Au quotidien : ce qui tourne sans vous (section sombre) ── */}
      <section id="automatisations" className="grain relative scroll-mt-6 overflow-clip py-24 sm:py-32">
        <div aria-hidden="true" className="ft-halo -top-40 right-[-10rem] h-[34rem] w-[34rem] bg-[#b94f18]/30" />
        <div aria-hidden="true" className="ft-halo bottom-[-14rem] left-[-12rem] h-[30rem] w-[30rem] bg-[#1f5c45]/40" style={{ "--d": "-7s" } as React.CSSProperties} />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-14 px-4 sm:px-6">
          <div className="apparition flex max-w-3xl flex-col gap-5">
            <p className={surtitre}>Au quotidien</p>
            <h2 className={titre}>
              Votre logement tourne, <em className="cu-serif text-accent">vous n&apos;avez rien à faire.</em>
            </h2>
          </div>
          <Projecteur className="grid gap-4 sm:grid-cols-2">
            {QUOTIDIEN.map((item, i) => (
              <li key={item.titre} className="apparition" style={retard(i % 2)}>
                <div className="cu-carte flex h-full flex-col gap-8 rounded-3xl p-7 sm:p-9">
                  <div className="rounded-2xl bg-bg/60 px-6 pt-6 pb-5 ring-1 ring-border">
                    <item.dessin />
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <h3 className="font-display text-2xl font-semibold tracking-tight">{item.titre}</h3>
                    <p className="leading-relaxed text-fg-muted">{item.texte}</p>
                  </div>
                </div>
              </li>
            ))}
          </Projecteur>
        </div>
      </section>

      <div className="theme-cuivre-clair">
        {/* ── Déroulé : photo qui reste à l'écran, étapes qui défilent ── */}
        <section id="deroule" className="scroll-mt-6 py-24 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-[0.85fr_1fr] lg:gap-20">
            <div className="flex flex-col gap-9 lg:sticky lg:top-10 lg:self-start">
              <div className="apparition flex flex-col gap-5">
                <p className={surtitre}>Comment ça marche</p>
                <h2 className={titre}>
                  Cinq étapes, <em className="cu-serif text-accent">de la visite au premier relevé.</em>
                </h2>
              </div>
              <div className="apparition ft-relief relative hidden aspect-[4/5] max-w-sm overflow-hidden rounded-3xl lg:block">
                <Image src={PHOTOS_FT.salon.src} alt={PHOTOS_FT.salon.alt} fill sizes="24rem" className="ft-glisse object-cover" />
              </div>
            </div>
            <ol className="ft-etapes relative flex flex-col gap-5">
              <span aria-hidden="true" className="absolute top-6 bottom-6 left-6 w-px bg-border" />
              <span aria-hidden="true" className="ft-trait absolute top-6 bottom-6 left-6 w-px bg-brand" />
              {ETAPES.map((etape, i) => (
                <li key={etape.titre} className="apparition relative flex gap-6">
                  <span
                    aria-hidden="true"
                    className="z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-fg font-display text-lg font-semibold text-bg"
                  >
                    {i + 1}
                  </span>
                  <div className="cu-carte flex flex-1 flex-col gap-2 rounded-2xl p-6 sm:p-7">
                    <h3 className="font-display text-2xl font-semibold tracking-tight">
                      <span className="sr-only">Étape {i + 1} : </span>
                      {etape.titre}
                    </h3>
                    <p className="leading-relaxed text-fg-muted">{etape.texte}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* ── Grande photo : l'accueil des voyageurs ── */}
      <section className="relative isolate overflow-clip py-32 sm:py-44">
        <Image src={PHOTOS_FT.porteVerte.src} alt={PHOTOS_FT.porteVerte.alt} fill sizes="100vw" className="ft-glisse -z-20 object-cover" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(13,20,17,0.95)_0%,rgba(13,20,17,0.82)_45%,rgba(13,20,17,0.35)_100%)]"
        />
        <div className="mx-auto flex max-w-6xl flex-col gap-7 px-4 sm:px-6">
          <p className={`apparition ${surtitre}`}>Pour vos voyageurs</p>
          <p className="apparition max-w-3xl font-display text-4xl leading-[1.04] font-semibold tracking-[-0.03em] text-balance sm:text-6xl">
            Chaque voyageur accueilli <em className="cu-serif text-accent">comme un invité.</em>
          </p>
          <ul className="apparition flex max-w-2xl flex-wrap gap-3">
            {["Réponses 24 h/24", "Arrivées et départs gérés", "Ménage entre chaque séjour"].map((texte) => (
              <li key={texte} className="cu-bouton-verre rounded-full px-5 py-2.5 text-sm font-medium">
                {texte}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="theme-cuivre-clair">
        {/* ── Questions fréquentes ── */}
        <section id="questions" className="scroll-mt-6 py-24 sm:py-28">
          <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6 lg:flex-row lg:gap-20">
            <div className="apparition flex flex-col gap-5 lg:w-96 lg:shrink-0">
              <p className={surtitre}>Questions fréquentes</p>
              <h2 className={titre}>
                Vos questions, <em className="cu-serif text-accent">nos réponses.</em>
              </h2>
              <p className="flex items-center gap-2.5 text-fg-muted">
                <MapPin aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-accent" />
                Aujourd&apos;hui dans le Grand Est
              </p>
              <Link href="/proprietaires" className="self-start border-b-2 border-brand pb-1 font-semibold transition-colors hover:text-accent">
                L&apos;offre en détail
              </Link>
            </div>
            <Accordion type="single" collapsible className="apparition flex-1">
              {FAQ.map((item) => (
                <AccordionItem key={item.q} value={item.q}>
                  <AccordionTrigger className="min-h-11 py-6 font-display text-lg font-semibold tracking-tight sm:text-xl [&>svg]:h-5 [&>svg]:w-5 [&>svg]:text-accent">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="max-w-2xl pb-6 text-base leading-relaxed">{item.r}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </div>

      {/* ── Estimation : le formulaire, sur fond sombre ── */}
      <section id="estimation" className="grain relative scroll-mt-6 overflow-clip py-24 sm:py-32">
        <div aria-hidden="true" className="ft-halo -top-32 left-1/3 h-[30rem] w-[40rem] bg-[#b94f18]/25" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6 lg:flex-row lg:gap-16">
          <div className="apparition flex flex-col gap-6 lg:w-[26rem] lg:shrink-0">
            <p className={surtitre}>Estimer mes revenus</p>
            <h2 className={titre}>
              Parlons de <em className="cu-serif text-accent">votre logement.</em>
            </h2>
            <p className="text-lg leading-relaxed text-fg-muted">
              Laissez-nous vos coordonnées : nous vous rappelons sous 24 h pour en parler et convenir d&apos;une visite,
              point de départ de l&apos;estimation.
            </p>
            <ul className="flex flex-col gap-3 text-fg-muted">
              {["Rappel sous 24 h", "Votre demande ne vous engage à rien", "Vos informations ne servent qu'à vous recontacter"].map((texte) => (
                <li key={texte} className="flex items-center gap-3">
                  <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" strokeWidth={2.5} />
                  {texte}
                </li>
              ))}
            </ul>
          </div>
          <div className="apparition flex-1">
            <FormulaireEstimation />
          </div>
        </div>
      </section>
    </div>
  );
}
