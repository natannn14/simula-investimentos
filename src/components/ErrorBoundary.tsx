import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui';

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
        <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
          <h1 className="text-3xl font-bold">Não foi possível mostrar esta tela</h1>
          <p>Recarregue a página. O que você cadastrou continua salvo neste navegador.</p>
          <details className="text-sm text-ardosia">
            <summary className="cursor-pointer py-2">Detalhe técnico</summary>
            <p className="max-h-32 overflow-auto font-mono">{this.state.error?.message || "Erro desconhecido"}</p>
          </details>
          <Button onClick={() => window.location.reload()}>Recarregar a página</Button>
        </main>
      );
    }

    return this.props.children;
  }
}
