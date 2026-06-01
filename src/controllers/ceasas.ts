import { Request, Response } from 'express';

import { ErrorReturn } from '@returns/errorReturn';
import { SuccessReturn } from '@returns/sucessReturn';
import Prisma from '@tools/prisma';
import {connectRedis} from '@utils/redis';
class Ceasas {

  destaques = async (req: Request, res: Response) => {
    try {
      const redis = await connectRedis();

      const cached = await redis.get('ceasaTracker:destaques');

      if (!cached) {
        return ErrorReturn({
          res,
          status: 503,
          msg: 'Cache ainda não disponível.',
        });
      }

      return SuccessReturn({
        msg: 'Dados destaque.',
        res,
        status: 200,
        data: JSON.parse(cached),
      });
    } catch (err) {
      return ErrorReturn({
        res,
        status: 500,
        msg: 'Erro interno do servidor.',
        error: err,
      });
    }
  };

  get_ceasas = async (req: Request, res: Response) => {
    try {
      const { id_ceasa } = req.params;

      const result = await Prisma.ceasa.findMany({
        select: {
          id_ceasa: true,
          estado: true,
          cidade: true,
          nome: true,
          endereco: true,
          config: {
            select: {
              dias_scrap: true,
            },
            where: { active: true },
          },
        },
        where: {
          active: true,
          ...(id_ceasa ? { id_ceasa: Number(id_ceasa) } : {}),
        },
      });
      const return_payload = result.map((ceasa) => {
        return {
          id_ceasa: ceasa.id_ceasa,
          estado: ceasa.estado,
          cidade: ceasa.cidade,
          nome: ceasa.nome,
          endereco: ceasa.endereco,
          dias_feira: ceasa.config?.dias_scrap ? ceasa.config.dias_scrap.split(',').map((d) => d.trim()) : [],
        };
      });
      return SuccessReturn({ msg: 'Ceasas coletadas com sucesso.', res: res, status: 200, data: return_payload });
    } catch (err) {
      console.log(err);
      return ErrorReturn({
        res: res,
        status: 500,
        msg: 'Erro interno do servidor.',
        error: err,
      });
    }
  };
  get_feiras = async (req: Request, res: Response) => {
    try {
      const { id_ceasa, data } = req.params;
      const { quantidade } = req.query;
      if (data) {
        const feira = await Prisma.feira.findFirst({
          select: {
            id_feira: true,
            data: true,
            ceasa: { select: { cidade: true } },
            tabelas: {
              select: {
                id_tabela: true,
                tabela_nome: true,
              },
            },
          },
          where: {
            id_ceasa: Number(id_ceasa),
            data: new Date(data),
          },
        });

        if (!feira) {
          return ErrorReturn({
            res,
            status: 404,
            msg: `Nenhuma feira encontrada para a data ${data}.`,
          });
        }

        const return_payload = {
          id_feira: feira.id_feira,
          data: feira.data,
          cidade: feira.ceasa.cidade,
          tabelas: feira.tabelas.map((t) => ({
            id_tabela: t.id_tabela,
            nome_tabela: t.tabela_nome,
            data: feira.data,
          })),
        };

        return SuccessReturn({
          msg: 'Feira encontrada com sucesso.',
          res,
          status: 200,
          data: return_payload,
        });
      }

      let take = Number(quantidade);
      if (!quantidade || isNaN(take)) take = 10;
      if (take < 0) take = 1;

      const result = await Prisma.feira.findMany({
        select: {
          id_feira: true,
          data: true,
          ceasa: { select: { cidade: true } },
          tabelas: {
            select: {
              id_tabela: true,
              tabela_nome: true,
              data: true,
            },
          },
        },
        where: {
          id_ceasa: Number(id_ceasa),
        },
        orderBy: {
          data: 'desc',
        },
        take: take === 0 ? undefined : take,
      });

      const return_payload = result.map((feira) => ({
        id_feira: feira.id_feira,
        data: feira.data,
        cidade: feira.ceasa.cidade,
        tabelas: feira.tabelas.map((t) => ({
          id_tabela: t.id_tabela,
          nome_tabela: t.tabela_nome,
          data: t.data,
        })),
      }));

      return SuccessReturn({
        msg: 'Feiras coletadas com sucesso.',
        res,
        status: 200,
        data: return_payload,
      });
    } catch (err) {
      return ErrorReturn({
        res,
        status: 500,
        msg: 'Erro interno do servidor.',
        error: err,
      });
    }
  };
}
export default new Ceasas();
