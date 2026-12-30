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
  PhoneCall,
  Receipt,
  Sofa,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DONNEES_FT, DonneesStructurees } from "@/components/site/donnees-structurees";
import { Compteur, Projecteur } from "@/components/ft/animations";
import { PHOTOS_FT } from "@/components/ft/photos";
import { RecuperationSession } from "@/components/site/recuperation-session";
import { getCurrentProfile } from "@/server/auth/session";
import { dashboardPathForRole } from "@/server/auth/guards";

const description =
  "Conciergerie F&T : nous gérons votre logement en location courte durée de A à Z, et nous accueillons chaque voyageur comme un invité.";

export const metadata: Metadata = {
  title: { absolute: "Conciergerie F&T — Location courte durée" },
  description,
  openGraph: { title: "Conciergerie F&T", description, type: "website" },
  alternates: { canonical: "/" },
};

/*
 * Accueil unique du site (« / ») depuis le retrait de Conciergerie Premium des
 * pages publiques (décision du Gérant, 2026-12-30) — page pilote de la refonte « mouvement et
 * profondeur » (2026-12-30). Structure habituelle d'un site de conciergerie
 * (accroche, chiffres, services, déroulé, questions, appel à l'action), mais
 * TOUT le contenu vient de la fiche offre F&T validée par le Gérant (voir
 * /proprietaires) : aucun avis, aucun chiffre d'activité, aucun logement n'est
 * inventé. Les photos sont des photos d'ambiance (components/ft/photos.ts).
 * Le parcours « Je cherche un séjour » reste caché tant que la réservation
 * directe n'existe pas.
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
    q: "Où intervenez-vous ?",
    r: "Dans le Grand Est. Une extension à toute la France est prévue, sans date fixée pour l'instant.",
  },
];

const BANDEAU = [...SERVICES.map((s) => s.titre), "Sans engagement", "Grand Est"];

const surtitre = "text-xs font-semibold tracking-[0.22em] text-accent uppercase";
const bouton =
  "ft-bouton group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-brand px-8 font-bold text-brand-fg hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand";
const fleche = "h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none";

/** Délai d'apparition en cascade (voir `.apparition` et `.ft-monte`). */
const retard = (i: number, pas = 90) => ({ "--d": `${i * pas}ms`, transitionDelay: `${i * pas}ms` }) as React.CSSProperties;

function ListeBandeau({ cachee = false }: { cachee?: boolean }) {
  return (
    <ul aria-hidden={cachee || undefined} className="items-center">
      {BANDEAU.map((mot) => (
        <li key={mot} className="flex items-center gap-8 pr-8 font-display text-2xl font-light whitespace-nowrap italic sm:text-3xl">
          {mot}
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
        </li>
      ))}
    </ul>
  );
}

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
    <>
      <DonneesStructurees donnees={DONNEES_FT} />
      <RecuperationSession />

      {/* ── Ouverture : texte à gauche, composition en plusieurs plans à droite ── */}
      <section className="grain relative overflow-clip">
        <div aria-hidden="true" className="ft-halo -top-40 -left-32 h-[32rem] w-[32rem] bg-[#3f6b52]/45" />
        <div
          aria-hidden="true"
          className="ft-halo top-1/3 right-[-10rem] h-[28rem] w-[28rem] bg-[#e3a07a]/20"
          style={{ "--d": "-6s" } as React.CSSProperties}
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-16 px-4 pt-14 pb-24 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pt-20 lg:pb-32">
          <div className="flex flex-col gap-7">
            <p className={`ft-monte ${surtitre} flex items-center gap-3`}>
              <span aria-hidden="true" className="h-px w-10 bg-accent" />
              Conciergerie de location courte durée
            </p>
            <h1 className="font-display text-[2.6rem] leading-[1.02] font-light tracking-tight text-balance sm:text-6xl lg:text-7xl">
              <span className="ft-monte block" style={retard(1)}>
                Votre maison entre de bonnes mains.
              </span>{" "}
              <em className="ft-monte block text-accent" style={retard(3)}>
                Votre séjour aussi.
              </em>
            </h1>
            <p className="ft-monte max-w-xl text-lg leading-relaxed text-fg-muted sm:text-xl" style={retard(5)}>
              Nous gérons votre logement de A à Z pour qu&apos;il vous rapporte, et nous accueillons chaque voyageur
              comme un invité.
            </p>
            <div className="ft-monte flex flex-col gap-5 sm:flex-row sm:items-center" style={retard(6)}>
              <Link href="/proprietaires#estimation" className={bouton}>
                Estimer mes revenus
                <ArrowRight aria-hidden="true" className={fleche} />
              </Link>
              <a
                href="#deroule"
                className="self-start border-b border-accent pb-1 text-fg transition-colors hover:text-accent sm:self-auto"
              >
                Voir comment ça se passe
              </a>
            </div>
            <ul className="ft-monte flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-fg-muted" style={retard(7)}>
              {["Commission de 20 %", "Sans engagement", "Rappel sous 24 h"].map((texte) => (
                <li key={texte} className="flex items-center gap-2">
                  <Check aria-hidden="true" className="h-4 w-4 text-accent" />
                  {texte}
                </li>
              ))}
            </ul>
          </div>

          {/* Les plans : arche en filigrane, photo, puis cartes flottantes au premier plan. */}
          <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
            <div className="ft-plan absolute inset-0" style={{ "--pl": "40px" } as React.CSSProperties}>
              <div
                aria-hidden="true"
                className="ft-devoile h-full w-full translate-x-5 -translate-y-5 rounded-t-[999px] rounded-b-3xl ring-1 ring-filet"
                style={retard(2)}
              />
            </div>
            <div className="ft-plan relative" style={{ "--pl": "-30px" } as React.CSSProperties}>
              <div
                className="ft-devoile ft-relief relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-3xl"
                style={retard(3)}
              >
                <Image
                  src={PHOTOS_FT.salleAManger.src}
                  alt={PHOTOS_FT.salleAManger.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 28rem, 24rem"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,36,30,0.15)_0%,transparent_35%,rgba(27,36,30,0.65)_100%)]"
                />
              </div>
            </div>

            <div className="ft-plan absolute top-[16%] -left-3 sm:-left-12" style={{ "--pl": "-110px" } as React.CSSProperties}>
              <div className="ft-devoile" style={retard(7)}>
                <div className="ft-flotte ft-verre flex items-center gap-3 rounded-2xl py-3 pr-5 pl-4">
                  <span className="font-display text-4xl leading-none text-accent">20&nbsp;%</span>
                  <span className="text-sm leading-tight text-fg">
                    de commission,
                    <br />
                    sans engagement
                  </span>
                </div>
              </div>
            </div>

            <div className="ft-plan absolute -right-2 bottom-[9%] sm:-right-8" style={{ "--pl": "-170px" } as React.CSSProperties}>
              <div className="ft-devoile" style={retard(9)}>
                <div
                  className="ft-flotte ft-verre flex items-center gap-3 rounded-2xl py-3 pr-5 pl-3"
                  style={{ "--d": "-3s" } as React.CSSProperties}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-fg">
                    <PhoneCall aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="text-sm leading-tight">
                    <span className="block font-bold text-fg">Rappel sous 24 h</span>
                    <span className="text-fg-muted">après votre demande</span>
                  </span>
                </div>
              </div>
            </div>

            <div
              className="ft-plan absolute -bottom-10 -left-2 hidden sm:block lg:-left-10"
              style={{ "--pl": "-70px" } as React.CSSProperties}
            >
              <div className="ft-devoile" style={retard(8)}>
                <div className="ft-relief relative h-28 w-28 overflow-hidden rounded-full ring-4 ring-bg">
                  <Image src={PHOTOS_FT.porteVerte.src} alt="" fill sizes="7rem" className="object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Bandeau défilant : ce dont nous nous occupons ── */}
      <section aria-label="Ce dont nous nous occupons" className="border-y border-border bg-bg-subtle py-6 text-fg-muted">
        <div className="ft-bandeau">
          <ListeBandeau />
          <ListeBandeau cachee />
        </div>
      </section>

      {/* ── L'offre en chiffres (fiche offre validée) ── */}
      <section className="relative py-20 sm:py-28">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6">
          <div className="apparition flex max-w-2xl flex-col gap-4">
            <p className={surtitre}>L&apos;offre en clair</p>
            <h2 className="font-display text-3xl font-light text-balance sm:text-5xl">
              Vous percevez les revenus. <em className="text-accent">Nous nous occupons du reste.</em>
            </h2>
          </div>
          <dl className="grid gap-px overflow-hidden rounded-3xl bg-border ring-1 ring-border sm:grid-cols-2 lg:grid-cols-4">
            {CHIFFRES.map((chiffre, i) => (
              <div key={chiffre.unite} className="apparition flex flex-col-reverse gap-3 bg-bg p-7 sm:p-8" style={retard(i)}>
                <dt className="leading-relaxed text-fg-muted">{chiffre.texte}</dt>
                <dd className="flex items-baseline gap-2 font-display font-light text-accent">
                  <Compteur valeur={chiffre.valeur} className="text-6xl tabular-nums sm:text-7xl" />
                  <span className="text-2xl italic">{chiffre.unite}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Services inclus ── */}
      <section className="grain relative overflow-clip bg-bg-subtle py-20 sm:py-28">
        <div aria-hidden="true" className="ft-halo top-10 right-[-12rem] h-[30rem] w-[30rem] bg-[#3f6b52]/35" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6">
          <div className="apparition flex max-w-2xl flex-col gap-4">
            <p className={surtitre}>Ce qui est inclus</p>
            <h2 className="font-display text-3xl font-light text-balance sm:text-5xl">
              Une gestion complète, <em className="text-accent">du premier clic au relevé mensuel.</em>
            </h2>
          </div>
          <Projecteur className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((service, i) => (
              <li
                key={service.titre}
                className={`apparition ${service.large ? "sm:col-span-2" : ""}`}
                style={retard(i % 4)}
              >
                <div className="ft-carte flex h-full flex-col gap-5 rounded-2xl p-6 sm:p-7">
                  <span className="ft-pastille flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/30">
                    <service.icon aria-hidden="true" strokeWidth={1.5} className="h-6 w-6" />
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className={`font-display ${service.large ? "text-3xl" : "text-xl"}`}>{service.titre}</h3>
                    <p className="leading-relaxed text-fg-muted">{service.texte}</p>
                  </div>
                </div>
              </li>
            ))}
          </Projecteur>
          <div className="apparition flex flex-col gap-4 rounded-2xl p-6 ring-1 ring-filet sm:flex-row sm:items-center sm:gap-8">
            <p className="font-display text-lg whitespace-nowrap text-accent">En option, sur devis</p>
            <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-8">
              {OPTIONS.map((option) => (
                <li key={option.texte} className="flex items-center gap-2.5 text-fg-muted">
                  <option.icon aria-hidden="true" strokeWidth={1.5} className="h-5 w-5 text-accent" />
                  {option.texte}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── Déroulé : photo qui reste à l'écran, étapes qui défilent ── */}
      <section id="deroule" className="scroll-mt-8 py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-[0.85fr_1fr] lg:gap-20">
          <div className="flex flex-col gap-8 lg:sticky lg:top-10 lg:self-start">
            <div className="apparition flex flex-col gap-4">
              <p className={surtitre}>Comment ça se passe</p>
              <h2 className="font-display text-3xl font-light text-balance sm:text-5xl">
                Cinq étapes, <em className="text-accent">de la visite au premier relevé.</em>
              </h2>
            </div>
            <div className="apparition ft-relief relative hidden aspect-[4/5] max-w-sm overflow-hidden rounded-3xl lg:block">
              <Image
                src={PHOTOS_FT.salon.src}
                alt={PHOTOS_FT.salon.alt}
                fill
                sizes="24rem"
                className="ft-glisse object-cover"
              />
            </div>
          </div>

          <ol className="ft-etapes relative flex flex-col gap-5">
            <span aria-hidden="true" className="absolute top-6 bottom-6 left-6 w-px bg-border" />
            <span aria-hidden="true" className="ft-trait absolute top-6 bottom-6 left-6 w-px bg-accent" />
            {ETAPES.map((etape, i) => (
              <li key={etape.titre} className="apparition relative flex gap-6">
                <span
                  aria-hidden="true"
                  className="z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bg font-display text-xl text-accent italic ring-1 ring-accent/50"
                >
                  {i + 1}
                </span>
                <div className="ft-carte flex flex-1 flex-col gap-2 rounded-2xl p-6">
                  <h3 className="font-display text-2xl">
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

      {/* ── Grande photo : l'accueil des voyageurs ── */}
      <section className="relative isolate overflow-clip py-28 sm:py-40">
        <Image
          src={PHOTOS_FT.porteVerte.src}
          alt={PHOTOS_FT.porteVerte.alt}
          fill
          sizes="100vw"
          className="ft-glisse -z-20 object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(20,27,22,0.94)_0%,rgba(20,27,22,0.8)_45%,rgba(20,27,22,0.35)_100%)]"
        />
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6">
          <p className={`apparition ${surtitre}`}>Pour vos voyageurs</p>
          <p className="apparition max-w-3xl font-display text-4xl leading-[1.08] font-light text-balance sm:text-6xl">
            Chaque voyageur accueilli <em className="text-accent">comme un invité.</em>
          </p>
          <ul className="apparition flex max-w-2xl flex-wrap gap-3 pt-2">
            {["Réponses 24 h/24", "Arrivées et départs gérés", "Ménage entre chaque séjour"].map((texte) => (
              <li key={texte} className="ft-verre rounded-full px-5 py-2.5 text-sm font-medium">
                {texte}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Questions fréquentes ── */}
      <section className="bg-bg-subtle py-20 sm:py-28">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 sm:px-6 lg:flex-row lg:gap-20">
          <div className="apparition flex flex-col gap-5 lg:w-80 lg:shrink-0">
            <p className={surtitre}>Questions fréquentes</p>
            <h2 className="font-display text-3xl font-light sm:text-5xl">
              Vos questions, <em className="text-accent">nos réponses.</em>
            </h2>
            <p className="flex items-center gap-2.5 text-fg-muted">
              <MapPin aria-hidden="true" strokeWidth={1.5} className="h-5 w-5 shrink-0 text-accent" />
              Aujourd&apos;hui dans le Grand Est
            </p>
            <Link href="/proprietaires" className="self-start border-b border-accent pb-1 text-fg transition-colors hover:text-accent">
              Découvrir toute l&apos;offre
            </Link>
          </div>
          <Accordion type="single" collapsible className="apparition flex-1">
            {FAQ.map((item) => (
              <AccordionItem key={item.q} value={item.q}>
                <AccordionTrigger className="min-h-11 py-5 font-display text-lg font-normal sm:text-xl [&>svg]:h-5 [&>svg]:w-5 [&>svg]:text-accent">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="max-w-2xl pb-5 text-base leading-relaxed">{item.r}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ── Appel à l'action final ── */}
      <section className="px-4 py-20 sm:px-6 sm:py-28">
        <div className="apparition ft-relief grain relative mx-auto flex max-w-6xl flex-col items-center gap-7 overflow-clip rounded-[2.5rem] bg-[linear-gradient(150deg,#2f4136_0%,#1e2822_70%)] px-6 py-16 text-center ring-1 ring-filet sm:py-24">
          <div aria-hidden="true" className="ft-halo -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 bg-[#e3a07a]/25" />
          <Image
            src="/brand/cle-ft-clair.svg"
            alt=""
            width={72}
            height={79}
            className="ft-flotte relative h-20 w-auto"
            unoptimized
          />
          <h2 className="relative max-w-2xl font-display text-4xl font-light text-balance sm:text-6xl">
            Parlons de <em className="text-accent">votre logement.</em>
          </h2>
          <p className="relative max-w-xl text-lg leading-relaxed text-fg-muted">
            Laissez-nous vos coordonnées : nous vous rappelons sous 24 h pour en parler et convenir d&apos;une visite,
            point de départ de l&apos;estimation.
          </p>
          <Link href="/proprietaires#estimation" className={`relative ${bouton}`}>
            Estimer mes revenus
            <ArrowRight aria-hidden="true" className={fleche} />
          </Link>
          <p className="relative text-sm text-fg-muted">Votre demande ne vous engage à rien.</p>
        </div>
      </section>
    </>
  );
}
