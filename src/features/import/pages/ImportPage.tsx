import { ImportWizard } from "../components/ImportWizard";

export default function ImportPage() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Importar Extrato</h1>
        <p className="text-zinc-400 text-sm font-medium mt-0.5">
          Importe o extrato OFX do seu banco e revise cada lançamento antes de confirmar.
        </p>
      </div>
      <ImportWizard />
    </div>
  );
}
