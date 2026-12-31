import type { Metadata } from "next";

import Link from "next/link";

import { LockIcon, MailIcon, YouTubeIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

type SectionProps = {
  heading: string;
  children: React.ReactNode;
};

function Section({ heading, children }: SectionProps) {
  return (
    <section className="mt-10 scroll-mt-24">
      <h2 className="text-lg font-semibold tracking-[-0.01em] text-text">{heading}</h2>
      <div className="mt-3 space-y-4 text-sm leading-6 text-text-muted">{children}</div>
    </section>
  );
}

function List({ children }: { children: React.ReactNode }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {children}
    </ul>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-6 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl"
          aria-label="MetricFlow home"
        >
          <LockIcon className="size-5 text-primary" />
          <span className="text-[17px] font-semibold tracking-[-0.025em] text-text">
            MetricFlow
          </span>
        </Link>
        <Link
          href="/"
          className="rounded-xl px-3 py-2 text-sm font-medium text-text-muted transition hover:text-text"
        >
          Back to home
        </Link>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pb-20 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Legal
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-text sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm leading-6 text-text-muted">
          Last updated: December 30, 2026. This policy explains what MetricFlow collects
          when you use it, why it collects it, and what you can ask us to change.
        </p>

        <Section heading="Who we are">
          <p>
            MetricFlow is a web application that shows YouTube analytics for a Google
            account you connect yourself. You can contact us at{" "}
            <a
              href="mailto:privacy@metricflow.example"
              className="font-medium text-primary underline decoration-[1.5px] underline-offset-2"
            >
              privacy@metricflow.example
            </a>
            .
          </p>
        </Section>

        <Section heading="What we collect">
          <List>
            <li>
              <strong className="font-medium text-text">Your Google account.</strong> Name,
              email address, and profile picture from Google so we can sign you in and show
              you your data.
            </li>
            <li>
              <strong className="font-medium text-text">YouTube data.</strong> Channel
              details, video titles and metadata, playlist details, and analytics from your
              channel and the last 365 days of your channel.
            </li>
            <li>
              <strong className="font-medium text-text">Access tokens.</strong> Encrypted
              Google tokens used to fetch YouTube data. They never reach your browser.
            </li>
            <li>
              <strong className="font-medium text-text">Basic usage data.</strong> The
              date and time of sign-in and sync runs, so we can keep the service working
              and debug errors.
            </li>
          </List>
          <p>
            We do not ask for your YouTube password. We do not read your email, contacts,
            or Drive files.
          </p>
        </Section>

        <Section heading="Why we collect it">
          <p>
            We use your data to sign you in, show you channel and video analytics, record
            sync history, and fix problems. We do not sell your data and do not show ads
            that are aimed at you.
          </p>
        </Section>

        <Section heading="Where it is stored and for how long">
          <p>
            Data is stored in a cloud database and on encrypted server storage. Tokens are
            encrypted before they are stored. We keep account data while your account is
            active. We delete account data when you delete your account or stop using
            MetricFlow, and we remove YouTube data on a reasonable schedule after that.
          </p>
        </Section>

        <Section heading="Sharing">
          <p>
            We share data only with the services that host MetricFlow and YouTube data
            access, such as Google and our database provider. We do not share your data
            with advertisers or other companies for their own use.
          </p>
        </Section>

        <Section heading="Your choices">
          <p>
            You can remove MetricFlow&apos;s access at any time in your Google Account. You
            can sign out to end your session. If you want your data deleted or a copy of
            your data, email us and we will help.
          </p>
        </Section>

        <Section heading="Security">
          <p>
            We use HTTPS, encrypt tokens, and keep Google tokens on the server. No system is
            perfect, so we keep improving our security practices.
          </p>
        </Section>

        <Section heading="Changes to this policy">
          <p>
            We may update this policy when the service changes. We will post the new version
            here and update the date at the top.
          </p>
        </Section>

        <Section heading="Contact">
          <p>
            Email{" "}
            <a
              href="mailto:privacy@metricflow.example"
              className="font-medium text-primary underline decoration-[1.5px] underline-offset-2"
            >
              privacy@metricflow.example
            </a>{" "}
            with questions about this policy or your data.
          </p>
        </Section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-5 py-6 text-xs text-text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>MetricFlow · Read-only YouTube access</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms-of-service" className="transition hover:text-text">
              Terms of Service
            </Link>
            <Link href="/privacy-policy" aria-current="page" className="font-medium text-text">
              Privacy Policy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}