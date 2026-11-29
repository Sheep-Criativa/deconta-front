import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteStatement, type Statement } from "../services/credit-card.service";

interface DeleteStatementDialogProps {
  statement: Statement | null;
  transactionCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}

export function DeleteStatementDialog({
  statement,
  transactionCount,
  open,
  onOpenChange,
  onDeleted,
}: DeleteStatementDialogProps) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!statement) return;
    setDeleting(true);
    try {
      await deleteStatement(statement.id, transactionCount > 0);
      toast.success("Fatura excluída!");
      onOpenChange(false);
      onDeleted();
    } catch (error) {
      const message = isAxiosError(error) ? error.response?.data?.error : null;
      toast.error(typeof message === "string" ? message : "Erro ao excluir fatura.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-white rounded-3xl border-none shadow-2xl p-8">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl font-black text-zinc-900 tracking-tight">
            Excluir fatura?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-zinc-500 font-medium">
            {transactionCount > 0 ? (
              <>
                Esta fatura possui <strong className="text-rose-600">{transactionCount} lançamento
                {transactionCount !== 1 ? "s" : ""}</strong> do cartão, que serão excluídos junto. Pagamentos
                feitos a partir de outras contas são mantidos.
              </>
            ) : (
              "A fatura está vazia. Uma nova será criada automaticamente no próximo lançamento do período."
            )}{" "}
            Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel className="rounded-xl h-11 font-bold border-zinc-200 text-zinc-600">
            Cancelar
          </AlertDialogCancel>
          <Button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-xl h-11 px-5 bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-lg shadow-rose-600/20"
          >
            {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
            Excluir fatura
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
