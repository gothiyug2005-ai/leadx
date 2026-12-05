import type { Metadata } from "next";
import Link from "next/link";

import { ContactLine, LegalPage } from "@/components/marketing/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of service",
  description:
    "The rules for using LeadX, including what you may and may not send.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of"
      accent="service"
      intro={
        <p>
          These terms are an agreement between you and{" "}
          {LEGAL.owner ?? "the team that runs LeadX"} for using LeadX. By
          signing in, you agree to them. Please read the{" "}
          <Link href="/privacy">privacy policy</Link> too.
        </p>
      }
    >
      <section>
        <h2>What LeadX does</h2>
        <p>
          LeadX helps you write personal emails to a list of people, send them
          from your own Gmail after you approve them, follow up, and track
          replies. It is currently offered free of charge as an early version
          and may change as we improve it.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>You must be at least 18 and able to agree to these terms.</li>
          <li>
            You are responsible for activity on your account and your connected
            Gmail.
          </li>
          <li>
            Keep your Google account secure and tell us if you suspect misuse.
          </li>
        </ul>
      </section>

      <section>
        <h2>Sending responsibly</h2>
        <p>
          LeadX is for personal, relevant outreach, not bulk marketing. You
          agree to:
        </p>
        <ul>
          <li>
            Only email people you have a genuine, lawful reason to contact.
          </li>
          <li>
            Not upload lists you are not allowed to use, such as scraped or
            bought lists without a lawful basis.
          </li>
          <li>
            Be truthful about who you are; never impersonate anyone or mislead
            people.
          </li>
          <li>
            Honour every request to stop. LeadX adds these people to your
            never-email list.
          </li>
          <li>
            Not send anything unlawful, abusive, harassing, fraudulent, or that
            infringes others&apos; rights.
          </li>
          <li>
            Follow the laws that apply to your emails and to the people you
            contact, and Google&apos;s terms for Gmail.
          </li>
        </ul>
        <p>
          LeadX enforces a daily sending limit and stops follow-ups when someone
          replies or opts out. We may suspend accounts that send spam or break
          these rules.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          You own your lists, emails and other content. You give us permission
          to store and process it only to provide LeadX to you, as described in
          the privacy policy. You are responsible for your content and for the
          emails sent from your account.
        </p>
      </section>

      <section>
        <h2>AI-written text</h2>
        <p>
          If AI writing is switched on, LeadX suggests emails and replies based
          on what you and your lists provide. Suggestions can be wrong. Always
          review an email before approving it; you decide what is sent.
        </p>
      </section>

      <section>
        <h2>Availability and changes</h2>
        <p>
          We work to keep LeadX running but cannot promise it will always be
          available or error-free. We may add, change or remove features. If we
          introduce paid plans, we will tell you before anything is charged.
        </p>
      </section>

      <section>
        <h2>Ending your use</h2>
        <p>
          You can stop using LeadX at any time, disconnect Gmail in Settings,
          and ask us to delete your account. We may suspend or end access if you
          break these terms or to protect other users or the service.
        </p>
      </section>

      <section>
        <h2>Limits on our responsibility</h2>
        <p>
          LeadX is provided &ldquo;as is&rdquo;. To the extent the law allows,
          we are not responsible for indirect or consequential losses, lost
          opportunities, or the outcome of any email you send, and our total
          responsibility is limited to the amount you paid us in the 12 months
          before the claim (currently nothing, as LeadX is free). Nothing here
          limits rights you have under law that cannot be limited.
        </p>
      </section>

      <section>
        <h2>Law and disputes</h2>
        <p>
          These terms are governed by the laws of India. Disputes will be
          handled by the courts of {LEGAL.location}, unless the law where you
          live says otherwise.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms and will change the date at the top; for
          important changes we will tell you in the app. Continuing to use LeadX
          after a change means you accept it. Questions: <ContactLine />.
        </p>
      </section>
    </LegalPage>
  );
}
