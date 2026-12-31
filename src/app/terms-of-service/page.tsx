import type { Metadata } from "next";

import Link from "next/link";

import { LockIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Terms of Service",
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

export default function TermsOfServicePage() {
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
          Terms of Service
        </h1>
        <p className="mt-4 text-sm leading-6 text-text-muted">
          Last updated: December 30, 2026. By using MetricFlow, you agree to these terms.
          If you do not agree, please do not use the service.
        </p>

        <Section heading="The service">
          <p>
            MetricFlow shows YouTube analytics for a Google account that you connect
            yourself. Read-only access means MetricFlow can view your channel, videos, and
            analytics, but it cannot upload, edit, comment, or delete anything on your
            channel.
          </p>
          <p>
            Features can change. Analytics sync and report exports may not be available in
            every release.
          </p>
        </Section>

        <Section heading="Your account">
          <ul>
            <li>You must sign in with a Google account that you own and control.</li>
            <li>Keep access to your Google account secure. You are responsible for your own credentials.</li>
            <li>You may remove MetricFlow&apos;s access at any time in your Google Account.</li>
            <li>
              Do not use MetricFlow for anything that is illegal or that breaks Google&apos;s
              terms. MetricFlow itself is not affiliated with YouTube or Google.
            </li>
          </ul>
        </Section>

        <Section heading="Your content">
          <p>
            You keep ownership of your channel, videos, and data. We only use the data you
            share with MetricFlow to provide the service to you.
          </p>
        </Section>

        <Section heading="Acceptable use">
          <ul>
            <li>Do not try to get access to other people&apos;s channels or data.</li>
            <li>Do not overload or misuse the service, for example with repeated automated requests.</li>
            <li>Do not use MetricFlow to harm another person or to break the law.</li>
          </ul>
        </Section>

        <Section heading="Third-party services">
          <p>
            MetricFlow uses Google services, including Google sign-in and the YouTube Data
            and Analytics APIs. Google&apos;s own terms and policies also apply. YouTube
            and Google are not responsible for MetricFlow.
          </p>
        </Section>

        <Section heading="Availability and changes">
          <p>
            We try to keep the service available, but it is provided as-is. We may pause,
            change, or end features, or stop the service, with reasonable notice. We are
            not responsible for outages or lost data caused by outside providers.
          </p>
        </Section>

        <Section heading="Disclaimers">
          <p>
            Analytics is provided as-is and may not be complete or exact. Do not rely on
            MetricFlow for decisions about money, legal matters, or anything else that
            needs a professional. Metrics can change if your YouTube settings or API data
            change.
          </p>
        </Section>

        <Section heading="Limitation of liability">
          <p>
            To the extent the law allows, MetricFlow and its operators are not liable for
            indirect or incidental losses, lost profits, or lost data. Our total liability
            is limited to the amount you paid for the service, which is currently nothing,
            if the service is free. Nothing here removes rights you have under consumer
            law.
          </p>
        </Section>

        <Section heading="Termination">
          <p>
            You can stop using MetricFlow at any time and delete your account. We may end
            access if you break these terms or misuse the service. Your right to your own
            data is not affected.
          </p>
        </Section>

        <Section heading="Changes to these terms">
          <p>
            We may update these terms when the service changes. We will post the new version
            here and update the date at the top. Continuing to use the service after a
            change means you accept the new terms.
          </p>
        </Section>

        <Section heading="Governing law">
          <p>
            These terms are governed by the laws of the jurisdiction where MetricFlow
            operates, without regard to conflict-of-law rules. If you live in a place with
            stronger consumer protections, those protections still apply.
          </p>
        </Section>

        <Section heading="Contact">
          <p>
            Email{" "}
            <a
              href="mailto:legal@metricflow.example"
              className="font-medium text-primary underline decoration-[1.5px] underline-offset-2"
            >
              legal@metricflow.example
            </a>{" "}
            with questions about these terms.
          </p>
        </Section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-5 py-6 text-xs text-text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>MetricFlow · Read-only YouTube access</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/privacy-policy" className="transition hover:text-text">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" aria-current="page" className="font-medium text-text">
              Terms of Service
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}