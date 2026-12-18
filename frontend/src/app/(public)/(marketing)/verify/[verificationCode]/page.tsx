export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ verificationCode: string }>;
}) {
  const { verificationCode } = await params;

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Certificate Verification
        </p>
        <h1 className="mt-2 text-xl font-bold text-foreground">
          Credential Lookup
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Verification code:{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            {verificationCode}
          </code>
        </p>
      </div>
    </section>
  );
}
