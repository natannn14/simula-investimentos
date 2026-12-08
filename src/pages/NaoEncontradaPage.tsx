import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NaoEncontradaPage() {
  return (
    <div className="space-y-4 py-8">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p>Este endereço não existe no app.</p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </div>
  );
}
