import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { usePortfolioStore } from "@/stores/portfolioStore";
import { useToastStore } from "@/stores/toastStore";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { Button } from "@/components/ui/Button";
import { TIPO_ATIVO_LABELS } from "@/utils/labels";
import { Eye, Edit2, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { formatCurrency, formatPercent } from "@/utils/format";
import { totalsByCurrency } from "@/domain/portfolio";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
} from "@/components/ui/Modal";

export function AtivosTable() {
  const ativos = useLiveQuery(() => db.ativos.toArray());
  const { openAtivoModal, openDetalhesModal } = usePortfolioStore();
  const { addToast, showError } = useToastStore();
  
  const [deleteId, setDeleteId] = useState<number | null>(null);

  if (!ativos) return <div className="p-4 text-center">Carregando carteira...</div>;
  if (ativos.length === 0) {
    return (
      <div className="space-y-3 rounded-[10px] border-2 border-dashed p-6">
        <p className="font-bold">Nenhum ativo cadastrado.</p>
        <Button onClick={() => openAtivoModal()}>Adicionar o primeiro ativo</Button>
      </div>
    );
  }

  const totalPorMoeda = new Map(totalsByCurrency(ativos).map((t) => [t.moeda, t.atual]));

  const handleToggleAtivo = async (id: number, currentStatus: boolean) => {
    try {
      await db.ativos.update(id, { ativo: !currentStatus });
      addToast(`Ativo ${!currentStatus ? 'ativado' : 'desativado'} com sucesso`, "success");
    } catch {
      showError("Alterar status", "Erro ao atualizar banco de dados");
    }
  };

  const handleDelete = async () => {
    if (deleteId === null) return;
    try {
      await db.ativos.delete(deleteId);
      addToast("Ativo excluído com sucesso", "success");
    } catch {
      showError("Excluir ativo", "Erro ao excluir do banco de dados");
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="min-w-0 border-y-2 border-tinta">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ticker</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead className="text-right">Qtd</TableHead>
            <TableHead className="text-right">Preço Médio</TableHead>
            <TableHead className="text-right">Preço Atual</TableHead>
            <TableHead className="text-right">Total Atual</TableHead>
            <TableHead className="text-right">Part. %</TableHead>
            <TableHead className="text-center">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ativos.map((ativo) => {
            const valorTotal = ativo.quantidade * ativo.precoAtual;
            const totalValor = totalPorMoeda.get(ativo.moeda) ?? 0;
            const participacao = totalValor > 0 ? valorTotal / totalValor : 0;
            const isAtivo = ativo.ativo;

            return (
              <TableRow key={ativo.id} className={!isAtivo ? "opacity-50" : ""}>
                <TableCell className="font-medium">{ativo.ticker}</TableCell>
                <TableCell className="text-xs">{TIPO_ATIVO_LABELS[ativo.tipo]}</TableCell>
                <TableCell className="text-right">{ativo.quantidade.toLocaleString()}</TableCell>
                <TableCell className="text-right">{formatCurrency(ativo.precoMedio, ativo.moeda)}</TableCell>
                <TableCell className="text-right">{formatCurrency(ativo.precoAtual, ativo.moeda)}</TableCell>
                <TableCell className="text-right">{formatCurrency(valorTotal, ativo.moeda)}</TableCell>
                <TableCell className="text-right">{formatPercent(participacao)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openDetalhesModal(ativo.id!)}
                      title="Ver Detalhes"
                      aria-label={`Ver detalhes de ${ativo.ticker}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openAtivoModal(ativo.id!)}
                      title="Editar Ativo"
                      aria-label={`Editar ${ativo.ticker}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleAtivo(ativo.id!, isAtivo)}
                      title={isAtivo ? "Desativar" : "Ativar"}
                      aria-label={`${isAtivo ? "Desativar" : "Ativar"} ${ativo.ticker}`}
                    >
                      {isAtivo ? <ToggleRight className="h-4 w-4 text-positivo" /> : <ToggleLeft className="h-4 w-4 text-ardosia" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteId(ativo.id!)}
                      title="Excluir Ativo"
                      aria-label={`Excluir ${ativo.ticker}`}
                      className="text-negativo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Modal open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Confirmar Exclusão</ModalTitle>
            <ModalDescription>
              Esta ação é irreversível. O ativo será permanentemente removido da sua carteira. 
              Tem certeza que deseja continuar?
            </ModalDescription>
          </ModalHeader>
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancelar</Button>
            <Button variant="outline" className="border-negativo text-negativo" onClick={handleDelete}>
              Sim, Excluir
            </Button>
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
