import { useState, useEffect } from 'react';
import { Settings, Save, Key } from 'lucide-react';
import { db } from '@/services/database';
import { Card, Input, Label, Button } from '@/components/ui';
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
    <div className="animate-fade-in space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary flex items-center gap-2">
          <Settings className="h-6 w-6" />
          Configurações
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Personalize as integrações e parâmetros do sistema
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Key className="h-5 w-5 text-primary dark:text-text-dark-primary" />
            <h2 className="text-lg font-semibold text-primary dark:text-text-dark-primary">
              Integração de Mercado
            </h2>
          </div>
          
          <div className="space-y-4">
            <p className="text-sm text-text-secondary dark:text-text-dark-secondary">
              Para sincronizar cotações automaticamente com o mercado financeiro, insira seu Token de API da <a href="https://brapi.dev" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">Brapi.dev</a>.
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="brapi_token">Brapi API Token</Label>
              <Input
                id="brapi_token"
                type="password"
                placeholder="Insira seu token (ex: xxxxxxxxxxxxxxxx)"
                value={brapiToken}
                onChange={(e) => setBrapiToken(e.target.value)}
                disabled={loading}
              />
              <p className="text-xs text-text-secondary">
                O token é salvo apenas localmente no seu navegador e nunca é compartilhado com nossos servidores.
              </p>
            </div>

            <Button onClick={handleSave} disabled={loading || saving} className="mt-4">
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
