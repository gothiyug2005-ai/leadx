import type { Metadata } from "next";

import { ContactLine, LegalPage } from "@/components/marketing/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What LeadX collects, why, who it is shared with, and your choices.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      accent="policy"
      intro={
        <p>
          LeadX helps you send personal cold emails from your own Gmail. This
          page explains, in plain words, what we collect, why, who helps us run
          the service, and the choices you have.{" "}
          {LEGAL.owner ? `LeadX is run by ${LEGAL.owner}.` : null}
        </p>
      }
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your account:</strong> your name, email address and profile
            photo from Google when you sign in.
          </li>
          <li>
            <strong>Your setup answers:</strong> your goal, a short description
            of you, what you offer, achievements you choose to add, a link, and
            your preferred tone.
          </li>
          <li>
            <strong>Your campaigns and contacts:</strong> the lists you upload
            or type in (names, email addresses, company, role, notes and any
            other columns), and the emails, follow-ups and replies LeadX writes
            or sends for you.
          </li>
          <li>
            <strong>Saved emails and files:</strong> emails you save as
            templates, and files you attach to a campaign. Files are kept in
            private storage that only your account can read, and are deleted
            when you remove them or delete the campaign.
          </li>
          <li>
            <strong>Gmail data:</strong> see the next section.
          </li>
          <li>
            <strong>Service records:</strong> a log of emails sent (to enforce
            your daily limit) and a count of AI requests (to keep costs fair).
          </li>
        </ul>
        <p>
          We use only the cookies needed to keep you signed in. We do not use
          advertising or tracking cookies.
        </p>
      </section>

      <section>
        <h2>Gmail access and Google user data</h2>
        <p>
          If you connect Gmail, LeadX asks Google for two permissions, and uses
          them only for these features:
        </p>
        <ul>
          <li>
            <strong>Send email on your behalf</strong> (<code>gmail.send</code>
            ): to send the emails and follow-ups you approve, from your own
            address.
          </li>
          <li>
            <strong>View your email messages</strong> (
            <code>gmail.readonly</code>): only to look inside the conversations
            LeadX started, so it can notice replies, bounces and out-of-office
            messages, stop follow-ups, and suggest an answer. LeadX does not
            browse, index or store the rest of your mailbox.
          </li>
        </ul>
        <p>
          Your Gmail access tokens are encrypted before they are stored. You can
          disconnect Gmail at any time in LeadX Settings or in your Google
          account (Security, Third-party access); disconnecting revokes
          LeadX&apos;s access immediately.
        </p>
        <p>
          LeadX&apos;s use and transfer to any other app of information received
          from Google APIs will adhere to the{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements. We do not sell Google user
          data, use it for advertising, or use it to train AI models, and no
          person reads it unless you ask us to (for example for support), it is
          needed for security, or the law requires it.
        </p>
      </section>

      <section>
        <h2>How we use your information</h2>
        <ul>
          <li>
            To run LeadX: write, schedule and send your emails, detect replies,
            and show your results.
          </li>
          <li>
            To keep it safe: enforce daily sending limits, honour unsubscribes,
            and prevent abuse.
          </li>
          <li>To support you when you contact us.</li>
        </ul>
        <p>We do not sell your data or the data of the people you contact.</p>
      </section>

      <section>
        <h2>Who helps us run LeadX</h2>
        <p>These providers process data for us, only to provide the service:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> database and sign-in.
          </li>
          <li>
            <strong>Vercel:</strong> hosting the website.
          </li>
          <li>
            <strong>Google:</strong> sign-in and Gmail sending.
          </li>
          <li>
            <strong>Inngest:</strong> running scheduled sends and reply checks.
          </li>
          <li>
            <strong>Anthropic</strong> (only if AI writing is switched on): your
            setup answers, a contact&apos;s details and email text are sent to
            write a personal email or sort a reply. Anthropic does not use this
            data to train its models.
          </li>
        </ul>
        <p>
          These providers may store data outside India. We may also disclose
          information if the law requires it.
        </p>
      </section>

      <section>
        <h2>The people you email</h2>
        <p>
          You are responsible for having a genuine reason to contact the people
          in your lists. Anyone who replies asking to stop is added to a
          never-email list and is not emailed again. If you received an email
          sent through LeadX and want your details removed, contact the sender,
          or us at <ContactLine />.
        </p>
      </section>

      <section>
        <h2>How long we keep data</h2>
        <p>
          We keep your data while your account is open. You can delete campaigns
          and contacts at any time. If you ask us to delete your account, we
          delete your data within 30 days, except records we must keep by law.
          Emails already sent remain in your own Gmail.
        </p>
      </section>

      <section>
        <h2>Your choices and rights</h2>
        <p>
          You can see and change your details in Settings, export your contacts
          as a spreadsheet, disconnect Gmail, and ask us to correct or delete
          your data. Under India&apos;s Digital Personal Data Protection Act,
          2023, you may also ask what personal data we hold about you and raise
          a grievance; write to <ContactLine />.
        </p>
        <p>LeadX is not meant for anyone under 18.</p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Data is sent over encrypted connections, each user can only access
          their own data, and Gmail tokens are encrypted at rest. No system is
          perfectly secure, but we work to protect your information and will
          tell you about a breach that affects you as the law requires.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If we change this policy we will update the date at the top, and tell
          you in the app for important changes. Questions or requests:{" "}
          <ContactLine />.
        </p>
      </section>
    </LegalPage>
  );
}
