import { BotaoLink } from "@/components/ui/button";
import { SimboloMarca } from "@/components/marca";

export default function NaoEncontrado() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm text-center">
        <SimboloMarca className="mx-auto size-12" />
        <h1 className="mt-5 font-display text-2xl font-semibold text-deep-950">Página não encontrada</h1>
        <p className="mt-1.5 text-mist-600">O endereço pode ter mudado ou o registro não existe mais.</p>
        <BotaoLink href="/" className="mt-6">
          Ir para o início
        </BotaoLink>
      </div>
    </main>
  );
}
