/** Footer for public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
        <p>SpecSentinel</p>
        <p>NONMEM dataset specifications, written and reviewed in one place.</p>
      </div>
    </footer>
  );
}
