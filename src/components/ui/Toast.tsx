import { useToastStore } from "@/stores/toastStore";
import { cn } from "@/utils/cn";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export function Toaster() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div role="status" className="fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-saindo={toast.saindo}
          className={cn(
            "toast pointer-events-auto relative flex w-full items-center overflow-hidden rounded-[10px] border-2 bg-superficie p-4 pr-12 shadow-lg",
            toast.type === "success" && "border-positivo",
            toast.type === "error" && "border-negativo text-negativo",
            toast.type === "info" && "border-contorno"
          )}
        >
          <div className="flex items-center gap-3">
            {toast.type === 'success' && <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-positivo" />}
            {toast.type === 'error' && <AlertCircle aria-hidden="true" className="h-5 w-5 shrink-0" />}
            {toast.type === 'info' && <Info aria-hidden="true" className="h-5 w-5 shrink-0" />}
            <p className="text-sm font-bold">{toast.message}</p>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            aria-label="Fechar aviso"
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2.5 text-tinta hover:bg-realce"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
