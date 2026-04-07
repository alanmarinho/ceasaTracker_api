import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { ErrorReturn } from '@returns/errorReturn';
import { SuccessReturn } from '@returns/sucessReturn';
import Prisma from '@tools/prisma';
class Files {
  get_tabela = async (req: Request, res: Response) => {
    try {
      const { id_tabela } = req.params;

      if (!id_tabela || isNaN(Number(id_tabela))) {
        return ErrorReturn({ msg: 'Tabela inválida', res, status: 400 });
      }

      const tabela = await Prisma.tabela.findFirst({
        select: { path: true, tabela_nome: true, feira: { select: { data: true, ceasa: { select: { nome: true } } } } },
        where: { id_tabela: Number(id_tabela) },
      });

      if (!tabela) {
        return ErrorReturn({ msg: 'Tabela não encontrada', res, status: 404 });
      }
      const filePath = path.resolve(__dirname, '../../', tabela.path);

      console.log(filePath);

      if (!fs.existsSync(filePath)) {
        return ErrorReturn({ msg: 'Arquivo não encontrado', res, status: 404 });
      }
      const data = tabela.feira.data as Date;
      const dia = String(data.getUTCDate()).padStart(2, '0');
      const mes = String(data.getUTCMonth() + 1).padStart(2, '0'); // Janeiro = 0
      const ano = data.getUTCFullYear();

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${tabela.feira.ceasa.nome}_${tabela.tabela_nome}_${dia}-${mes}-${ano}.pdf"`,
      );
      res.setHeader('X-Filename', `${tabela.feira.ceasa.nome}_${tabela.tabela_nome}_${dia}-${mes}-${ano}.pdf`);
      res.setHeader('Access-Control-Expose-Headers', 'X-Filename');
      return res.sendFile(filePath);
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
export default new Files();
