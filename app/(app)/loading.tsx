// Esqueleto da área logada: título e lista de níveis, no lugar do conteúdo.
export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <div className="esqueleto mb-2 h-8 w-48" />
      <div className="esqueleto mb-8 h-4 w-72 max-w-full" />
      <div className="rounded-2xl border border-mist-200 bg-white">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="border-b border-mist-200 px-5 py-4 last:border-0">
            <div className="flex justify-between">
              <div className="esqueleto h-4 w-40" />
              <div className="esqueleto h-4 w-16" />
            </div>
            <div className="esqueleto mt-3 h-2.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
