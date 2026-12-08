import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Card, Button } from '@/components/ui';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
          <Card className="max-w-md p-8 text-center shadow-lg border-red-200 dark:border-red-900/50 bg-white dark:bg-slate-800">
            <div className="flex justify-center mb-6">
              <div className="bg-red-100 dark:bg-red-900/30 p-4 rounded-full text-red-600 dark:text-red-500">
                <AlertTriangle size={48} />
              </div>
            </div>
            
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              Não foi possível mostrar esta tela
            </h1>
            
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Recarregue a página. O que você cadastrou continua salvo neste navegador.
            </p>

            <details className="mb-6 text-left text-xs text-slate-700 dark:text-slate-300">
              <summary className="cursor-pointer">Detalhe técnico</summary>
              <p className="mt-2 max-h-32 overflow-auto font-mono">{this.state.error?.message || "Erro desconhecido"}</p>
            </details>

            <Button 
              onClick={() => window.location.reload()} 
              className="w-full gap-2 bg-primary hover:bg-primary/90 text-white"
            >
              <RefreshCcw size={16} />
              Recarregar a página
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
