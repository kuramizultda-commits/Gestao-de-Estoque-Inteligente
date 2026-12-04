export function EmConstrucao({
  titulo,
  etapa,
  requisitos,
}: {
  titulo: string;
  etapa: number;
  requisitos: string;
}) {
  return (
    <section className="mx-auto w-full max-w-3xl p-4">
      <h1 className="text-2xl font-semibold">{titulo}</h1>
      <p className="mt-2 text-neutral-600">
        Em construção: Etapa {etapa} ({requisitos}).
      </p>
    </section>
  );
}
