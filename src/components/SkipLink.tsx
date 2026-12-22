export function SkipLink({ hindi = false }: { hindi?: boolean }) {
  return (
    <a
      href="#content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-12 focus:items-center focus:rounded-[2px] focus:border focus:border-green focus:bg-paper-raised focus:px-4 focus:text-ink"
    >
      {hindi ? "सीधे मुख्य सामग्री पर जाएँ" : "Skip to content"}
    </a>
  );
}
