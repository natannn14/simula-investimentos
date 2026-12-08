import { useToastStore } from "@/stores/toastStore";
import { cn } from "@/utils/cn";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export function Toaster() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div role="status" className="fixed bottom-20 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none md:bottom-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "toast pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border bg-card p-4 pr-10 shadow-lg",
            toast.type === "success" && "border-green-600 text-green-700 dark:text-green-400",
            toast.type === "error" && "border-red-600 text-destructive",
            toast.type === "info" && "text-card-foreground"
          )}
        >
          <div className="flex items-center gap-3">
            {toast.type === 'success' && <CheckCircle2 className="h-5 w-5" />}
            {toast.type === 'error' && <AlertCircle className="h-5 w-5" />}
            {toast.type === 'info' && <Info className="h-5 w-5" />}
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            aria-label="Fechar aviso"
            className="absolute right-2 top-2 rounded-md p-1 opacity-50 transition-opacity hover:opacity-100 focus:opacity-100 focus:outline-none focus:ring-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
