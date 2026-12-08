import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { db } from '@/services/database';
import { Input, Label, Button } from '@/components/ui';
import { TituloPagina } from '@/components/TituloPagina';
import { useToastStore } from '@/stores';

export function ConfiguracoesPage() {
  const [brapiToken, setBrapiToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToastStore();

  useEffect(() => {
    async function loadConfig() {
      try {
        const config = await db.configuracoes.where('chave').equals('brapi_token').first();
        if (config) {
          setBrapiToken(config.valor);
        }
      } catch (err) {
        console.error("Erro ao carregar configurações", err);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const existing = await db.configuracoes.where('chave').equals('brapi_token').first();
      if (existing) {
        await db.configuracoes.update(existing.id!, {
          valor: brapiToken,
          updatedAt: new Date().toISOString()
        });
      } else {
        await db.configuracoes.add({
          chave: 'brapi_token',
          valor: brapiToken,
          tipo: 'string',
          categoria: 'geral',
          updatedAt: new Date().toISOString()
        });
      }
      addToast('Configurações salvas com sucesso', 'success');
    } catch (err) {
      console.error(err);
      addToast('Erro ao salvar configurações', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <TituloPagina titulo="Configurações" descricao="Atualização automática de cotações." />

      <section className="max-w-xl border-t-2 border-tinta pt-5">
        <h2 className="mb-3 text-xl font-bold">Cotações</h2>

          <div className="space-y-4">
            <p className="text-sm text-ardosia">
              Para atualizar os preços dos seus ativos, informe um token da <a href="https://brapi.dev" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">brapi.dev</a>.
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="brapi_token">Token da brapi.dev</Label>
              <Input
                id="brapi_token"
                type="password"
                placeholder="Cole o token aqui"
                value={brapiToken}
                onChange={(e) => setBrapiToken(e.target.value)}
                disabled={loading}
              />
              <p className="text-sm text-ardosia">
                O token fica salvo neste navegador e é enviado à brapi.dev a cada consulta de preço.
              </p>
            </div>

            <Button onClick={handleSave} disabled={loading || saving} className="mt-4">
              <Save />
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
      </section>
    </div>
  );
}
