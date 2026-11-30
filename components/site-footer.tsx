/** Attribution stays visible: both providers require source credit. */
export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-navy-700/80">
      <div className="mx-auto flex w-full max-w-[var(--container-page)] flex-col gap-4 px-4 py-8 text-sm text-ice-soft sm:flex-row sm:items-start sm:justify-between sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-1.5">
          <p>
            Event data courtesy of{" "}
            <a
              href="https://bushdrum.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 hover:decoration-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
            >
              Bushdrum
            </a>{" "}
            and{" "}
            <a
              href="https://nawhe.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 hover:decoration-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
            >
              nawhe
            </a>
            .
          </p>
          <p className="text-ice-muted">
            EventRadar links to listings available from those sources; coverage varies by city.
            It does not sell tickets or host events.
          </p>
        </div>
        <p className="shrink-0 text-ice-muted">&copy; 2026 EventRadar Nigeria</p>
      </div>
    </footer>
  );
}
