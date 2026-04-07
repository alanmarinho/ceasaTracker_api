import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { ErrorReturn } from '@returns/errorReturn';
import { SuccessReturn } from '@returns/sucessReturn';
import Prisma from '@tools/prisma';
class ProdutosController {
  get_produtos = async (req: Request, res: Response) => {
    try {
      const { id_tabela } = req.params;
      if (!id_tabela || isNaN(Number(id_tabela))) {
        return ErrorReturn({ msg: 'Tabela inválida', res, status: 400 });
      }
      const result = await Prisma.produtos.findMany({
        select: {
          id_ceasa: true,
          id_tabela: true,
          data: true,
          produto_nome: true,
          medida_unidade: true,
          situacao: true,
          preco_minimo: true,
          preco_medio: true,
          preco_maximo: true,
          procedencia: true,
        },
        where: { id_tabela: Number(id_tabela), AND: { active: true } },
      });
      const return_payload = {
        id_tabela: result[0]?.id_tabela ?? null,
        id_ceasa: result[0]?.id_ceasa ?? null,
        data: result[0]?.data ?? null,
        produtos: result.map((item) => ({
          produto_nome: item.produto_nome,
          medida_unidade: item.medida_unidade,
          situacao: item.situacao,
          preco_minimo: item.preco_minimo,
          preco_medio: item.preco_medio,
          preco_maximo: item.preco_maximo,
          procedencia: item.procedencia,
        })),
      };
      return SuccessReturn({ msg: 'Produtos coletados com sucesso', res, status: 200, data: return_payload });
    } catch (err) {
      console.error('Erro em get_tabela:', err);
      return ErrorReturn({
        res,
        status: 500,
        msg: 'Erro interno do servidor',
        error: err,
      });
    }
  };
}
export default new ProdutosController();
