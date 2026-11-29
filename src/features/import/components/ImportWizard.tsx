import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { type Account, getAccounts } from "@/features/dashboard/services/account.service";
import {
  type Responsible,
  getResponsibles,
} from "@/features/dashboard/services/responsible.service";
import { EMPTY_SESSION, type ImportSession } from "../types/import.types";
import { UploadStep } from "./steps/UploadStep";
import { CuratorshipStep } from "./steps/CuratorshipStep";
import { ConfirmStep } from "./steps/ConfirmStep";
import { ImportStepper } from "./ImportStepper";

type Step = "upload" | "curatorship" | "confirm";

const STEPS: { id: Step; label: string }[] = [
  { id: "upload", label: "Arquivo" },
  { id: "curatorship", label: "Revisão" },
  { id: "confirm", label: "Confirmação" },
];

export function ImportWizard() {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("upload");
  const [session, setSession] = useState<ImportSession>(EMPTY_SESSION);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function load(userId: number) {
      try {
        const [accountList, responsibleList] = await Promise.all([
          getAccounts(userId),
          getResponsibles(userId),
        ]);
        if (cancelled) return;
        setAccounts(accountList);
        setResponsibles(responsibleList.filter((r) => r.isActive));
      } catch (error) {
        console.error("Falha ao carregar contas e responsáveis", error);
        if (!cancelled) toast.error("Não foi possível carregar suas contas e responsáveis.");
      }
    }

    void load(user.id);
    return () => {
      cancelled = true;
    };
  }, [user]);

  const currentIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="space-y-5">
      <ImportStepper steps={STEPS} currentIndex={currentIndex} />

      {step === "upload" && (
        <UploadStep
          session={session}
          accounts={accounts}
          responsibles={responsibles}
          onSessionChange={setSession}
          onNext={() => setStep("curatorship")}
        />
      )}
      {step === "curatorship" && (
        <CuratorshipStep
          session={session}
          responsibles={responsibles}
          onSessionChange={setSession}
          onBack={() => setStep("upload")}
          onNext={() => setStep("confirm")}
        />
      )}
      {step === "confirm" && (
        <ConfirmStep
          session={session}
          accounts={accounts}
          responsibles={responsibles}
          onBack={() => setStep("curatorship")}
        />
      )}
    </div>
  );
}
