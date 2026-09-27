import type { Metadata } from "next";

export const metadata: Metadata = { title: "Politique de confidentialité" };

/**
 * Modèle, à faire valider par un juriste : seuls les traitements que le site
 * fait réellement aujourd'hui y figurent, et chaque information que le Gérant
 * n'a pas encore donnée reste « [À COMPLÉTER] » (jamais inventée). À mettre à
 * jour à chaque module de la gestion locative qui enregistre de nouvelles
 * données (voyageurs, réservations, équipe…) — docs/gestion-locative/.
 */
export default function PrivacyPolicyPage() {
  return (
    <main id="contenu" className="theme-ft mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <p className="text-sm font-medium tracking-widest text-warning uppercase">
        Modèle — à faire valider par un juriste avant mise en production
      </p>
      <h1 className="mt-2 font-display text-3xl font-light text-fg">Politique de confidentialité</h1>
      <p className="mt-2 text-sm text-fg-muted">Dernière mise à jour : 27 septembre 2026.</p>

      <div className="mt-8 flex max-w-none flex-col gap-6 text-sm leading-relaxed text-fg">
        <section>
          <h2 className="font-display text-lg text-fg">1. Responsable de traitement</h2>
          <p className="mt-2 text-fg-muted">
            [À COMPLÉTER : raison sociale, forme juridique, SIRET, adresse du siège social] exploite
            Conciergerie F&amp;T et est responsable du traitement des données décrites ci-dessous. Pour
            toute question relative à vos données personnelles, contactez [À COMPLÉTER : adresse e-mail
            dédiée].
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">2. Données collectées et finalités</h2>
          <ul className="mt-2 list-disc pl-5 text-fg-muted">
            <li>
              <strong>Demande d&apos;estimation</strong> (propriétaires) : nom, téléphone et e-mail,
              ville et type du logement, nombre de couchages, résidence principale ou secondaire, message
              libre — pour vous rappeler et étudier la mise en gestion de votre logement, avec votre
              accord donné dans le formulaire. Base légale : [À COMPLÉTER après avis d&apos;un conseil].
            </li>
            <li>
              <strong>Messages reçus par la conciergerie</strong> (voyageurs, propriétaires,
              prestataires) : le Gérant peut les confier à un assistant qui prépare un brouillon de
              réponse ; le Gérant relit et envoie lui-même. Les numéros de carte bancaire et les IBAN
              sont masqués avant tout enregistrement. Base légale : [À COMPLÉTER après avis d&apos;un
              conseil].
            </li>
            <li>
              <strong>Compte du Gérant</strong> (e-mail, nom) : authentification à l&apos;espace de
              gestion.
            </li>
          </ul>
          <p className="mt-2 text-fg-muted">
            Aucune donnée bancaire n&apos;est enregistrée par le site. Les liens envoyés aux voyageurs
            (guide du logement) et aux propriétaires ne collectent aucune donnée.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">3. Destinataires des données</h2>
          <p className="mt-2 text-fg-muted">
            Vos données ne sont accessibles qu&apos;au Gérant de Conciergerie F&amp;T et à ses
            sous-traitants techniques : hébergement du site (Vercel), base de données et
            authentification (Supabase, Union européenne), préparation des brouillons de réponse
            (Anthropic, fournisseur du modèle d&apos;IA — [À COMPLÉTER : pays de traitement et
            garanties]), et envoi d&apos;e-mails (Resend, lorsqu&apos;il sera activé). Aucune donnée
            n&apos;est vendue à des tiers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">4. Durée de conservation</h2>
          <p className="mt-2 text-fg-muted">[À COMPLÉTER après avis d&apos;un conseil, pour chaque catégorie de données.]</p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">5. Vos droits</h2>
          <p className="mt-2 text-fg-muted">
            Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification,
            d&apos;effacement, de limitation, d&apos;opposition et de portabilité de vos données. Pour
            les exercer, contactez [À COMPLÉTER : adresse e-mail de contact].
          </p>
          <p className="mt-2 text-fg-muted">
            Vous disposez également du droit d&apos;introduire une réclamation auprès de la CNIL (
            <a href="https://www.cnil.fr" target="_blank" rel="noreferrer" className="underline">
              www.cnil.fr
            </a>
            ) si vous estimez que le traitement de vos données n&apos;est pas conforme à la
            réglementation.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">6. Sécurité</h2>
          <p className="mt-2 text-fg-muted">
            L&apos;accès aux données est réservé au Gérant, et contrôlé à la fois par le site et par la
            base de données elle-même. Chaque action sensible est inscrite dans un journal qui ne peut
            être ni modifié ni effacé.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg text-fg">7. Cookies</h2>
          <p className="mt-2 text-fg-muted">
            Nous utilisons uniquement des cookies strictement nécessaires au fonctionnement du site
            (maintien de la session de connexion du Gérant). Aucun cookie de mesure d&apos;audience ou
            publicitaire n&apos;est déposé.
          </p>
        </section>
      </div>
    </main>
  );
}
