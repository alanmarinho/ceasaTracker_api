import { Request, Response } from 'express';

import { ErrorReturn } from '@returns/errorReturn';
import { SuccessReturn } from '@returns/sucessReturn'
import {mainChards,productSchema,querySchema,searchProdutosRandom} from '@validations/dashboard';
import prisma from '@tools/prisma';
import { Prisma } from '@src/generated/prisma';
import {connectRedis} from '@utils/redis';


class Dashboard {

    search_produtos_random = async (req: Request, res: Response) => {
        try {

            const data = searchProdutosRandom.parse(req.query);
            const dateFilter =  data.periodo_dias === 'all'
                    ? Prisma.empty
                    : Prisma.sql`AND p.data >= NOW() - INTERVAL ${data.periodo_dias} DAY`;

            const result:any[]= await prisma.$queryRaw`
                WITH produtos_validos AS (
                    SELECT
                        p.produto_nome,
                        p.medida_unidade,
                        p.id_ceasa,
                        COUNT(*) as total
                    FROM ceasaTracker.produtos p
                    INNER JOIN ceasaTracker.ceasa c
                        ON c.id_ceasa = p.id_ceasa
                    WHERE p.active = TRUE
                    
                    AND c.active = 1
                    AND p.preco_medio > 0
                    GROUP BY
                        p.produto_nome,
                        p.medida_unidade,
                        p.id_ceasa
                    HAVING COUNT(*) >= 10
                ),

                randomizados AS (
                    SELECT *
                    FROM produtos_validos
                    ORDER BY RAND()
                    LIMIT ${data.quantidade}
                )

                SELECT
                    p.produto_nome,
                    p.medida_unidade,
                    p.tabela_nome,
                    p.preco_medio,
                    p.preco_minimo,
                    p.preco_maximo,
                    p.data,
                    c.nome AS nome_ceasa
                FROM ceasaTracker.produtos p
                INNER JOIN randomizados r
                    ON p.produto_nome = r.produto_nome
                AND p.medida_unidade = r.medida_unidade
                AND p.id_ceasa = r.id_ceasa
                INNER JOIN ceasaTracker.ceasa c
                    ON c.id_ceasa = p.id_ceasa
                WHERE p.active = TRUE
                ${dateFilter}
                AND p.preco_medio > 0
                ORDER BY p.produto_nome, p.data ASC;
            `
        const produtos = Object.values(
            result.reduce((acc: any, item: any) => {
                const key = `${item.nome_ceasa}_${item.produto_nome}_${item.tabela_nome}`;

                const data = item.data.toISOString().split('T')[0];

                if (!acc[key]) {
                acc[key] = {
                    nome_ceasa: item.nome_ceasa,
                    produto_nome: item.produto_nome,
                    tabela_nome: item.tabela_nome,
                    medida_unidade: item.medida_unidade,

                    meta: {
                    periodo: data.periodo_dias,
                    total_pontos: 0,
                    inicio: data,
                    fim: data,
                    },

                    dados: [],
                };
                }

                const group = acc[key];

                group.dados.push({
                preco_medio: Number(item.preco_medio),
                preco_minimo: Number(item.preco_minimo),
                preco_maximo: Number(item.preco_maximo),
                data,
                });

                group.meta.total_pontos += 1;

                if (data < group.meta.inicio) group.meta.inicio = data;
                if (data > group.meta.fim) group.meta.fim = data;

                return acc;
            }, {})
        );

        return SuccessReturn({
            res: res,
            status: 200,
            msg: 'Produtos coletados com sucesso.',
            data: produtos
        });

        } catch (err) {
            return ErrorReturn({
                res,
                status: 500,
                msg: 'Erro interno do servidor',
                data: null,
                error: err,
            });
        }
    }

    search_produtos = async (req: Request, res: Response) => {
        try {
        const periodo_dias = String(req.query.periodo_dias || '90').trim();
        const q = String(req.query.q || '').trim();
        const tens_split = q.split(' ').filter((part) => part.length > 0);
        const whereConditions = tens_split.map((term) =>
            Prisma.sql`
            (
                p.produto_nome LIKE ${`%${term}%`}
                OR c.nome LIKE ${`%${term}%`}
            )
            `
        );

        if (periodo_dias !== "all") {
        whereConditions.push(Prisma.sql`
            p.data >= NOW() - INTERVAL ${Number(periodo_dias)} DAY
        `);
        }
        const result: {id_produto: number, produto_nome: string, medida_unidade: string, nome_ceasa: string, tabela_nome: string}[] = await prisma.$queryRaw`
            SELECT
            MAX(p.id_produto) AS id_produto,
            p.produto_nome,
            p.medida_unidade,
            c.nome AS nome_ceasa,
            p.tabela_nome
            FROM produtos p
            INNER JOIN ceasa c
            ON c.id_ceasa = p.id_ceasa
            WHERE
            p.active = 1
            AND ${Prisma.join(whereConditions, ' AND ')}
            GROUP BY
            p.produto_nome,
            p.medida_unidade,
            c.nome,
            p.tabela_nome
            ORDER BY
                LOCATE(${tens_split[0]}, p.produto_nome),
                p.produto_nome ASC,
                LENGTH(p.produto_nome)
            LIMIT 5
        `;

        if (result.length === 0) {
            return SuccessReturn({ msg: 'Nenhum produto encontrado', res, status: 200, data: { produtos: [] } });
        }

        const return_payload = {
            produtos: result.map((item) => ({
            id_produto: item.id_produto,
            produto_nome: item.produto_nome,
            medida_unidade: item.medida_unidade,
            nome_ceasa: item.nome_ceasa,
            tabela_nome: item.tabela_nome,
            })),
        }
        return SuccessReturn({ msg: 'Produtos coletados com sucesso', res, status: 200, data: return_payload });
        } catch (err) {
        return ErrorReturn({
            res,
            status: 500,
            msg: 'Erro interno do servidor',
            data: null,
            error: err,
        });
        }
    }

    main_chards = async (req: Request, res: Response) => {
        try {
            const data = mainChards.parse(req.query);

            switch (data.chard_id) {
                case 'comparacao_produtos':
                    return this._chard_comparacao_produtos(req, res);
                case 'analise_produto':
                    return this._chard_analise_produtos(req, res);
                case 'destaques':
                    return this._chart_destaques(req, res);
                default:
                    return ErrorReturn({
                        res: res,
                        status: 400,
                        msg: 'Chard ID inválido.',
                    });
            }   
        } catch (err) {
            return ErrorReturn({
                res: res,
                status: 500,
                msg: 'Erro interno do servidor.',
                error: err,
            });
        }
    }

    _chard_comparacao_produtos = async (req: Request, res: Response) => {
        try{
            const query = querySchema.parse(req.query);
            const data = productSchema.parse(JSON.parse(query.q));

            const dateFilter =  data.periodo_dias === 'all'
                    ? Prisma.empty
                    : Prisma.sql`AND p.data >= NOW() - INTERVAL ${data.periodo_dias} DAY`;

            const result: any[] = await prisma.$queryRaw`
                WITH produtos_ordenados AS (
                    SELECT
                        p.*,
                        ROW_NUMBER() OVER (
                            PARTITION BY
                                p.produto_nome,
                                p.medida_unidade,
                                p.id_ceasa
                            ORDER BY p.data DESC
                        ) AS rn
                    FROM ceasaTracker.produtos p
                    INNER JOIN ceasaTracker.ceasa c
                        ON c.id_ceasa = p.id_ceasa
                    WHERE p.active = TRUE
                    AND p.preco_medio > 0
                    AND c.active = 1

                    AND p.produto_nome = ${data.nome_produto}
                    AND p.medida_unidade = ${data.unidade_medida}
                    AND c.nome = ${data.nome_ceasa}

                    ${dateFilter}
                )

                SELECT
                    po.produto_nome,
                    po.tabela_nome,
                    po.preco_medio,
                    po.preco_minimo,
                    po.preco_maximo,
                    po.data,
                    po.medida_unidade,
                    c.nome AS nome_ceasa
                FROM produtos_ordenados po
                INNER JOIN ceasaTracker.ceasa c
                    ON c.id_ceasa = po.id_ceasa
                WHERE rn <= 500
                ORDER BY data ASC;
                `;

        const produtos = Object.values(
        result.reduce((acc: any, item: any) => {
            const key = `${item.nome_ceasa}_${item.produto_nome}_${item.tabela_nome}`;

            const data = item.data.toISOString().split('T')[0];

            if (!acc[key]) {
            acc[key] = {
                nome_ceasa: item.nome_ceasa,
                produto_nome: item.produto_nome,
                tabela_nome: item.tabela_nome,
                medida_unidade: item.medida_unidade,

                meta: {
                periodo: data.periodo_dias,
                total_pontos: 0,
                inicio: data,
                fim: data,
                },

                dados: [],
            };
            }

            const group = acc[key];

            group.dados.push({
            preco_medio: Number(item.preco_medio),
            preco_minimo: Number(item.preco_minimo),
            preco_maximo: Number(item.preco_maximo),
            data,
            });

            group.meta.total_pontos += 1;

            if (data < group.meta.inicio) group.meta.inicio = data;
            if (data > group.meta.fim) group.meta.fim = data;

            return acc;
        }, {})
        );

            return SuccessReturn({
                res: res,
                status: 200,
                msg: 'Dados coletados com sucesso.',
                data: produtos
            });
        } catch (err) {
            return ErrorReturn({
                res: res,
                status: 500,
                msg: 'Erro interno do servidor.',
                error: err,
            });
        }
    }
    _chard_analise_produtos = async (req: Request, res: Response) => {
        try{
            const query = querySchema.parse(req.query);
            const data = productSchema.parse(JSON.parse(query.q));

            const dateFilter =  data.periodo_dias === 'all'
                    ? Prisma.empty
                    : Prisma.sql`AND p.data >= NOW() - INTERVAL ${data.periodo_dias} DAY`;

            const result: any[] = await prisma.$queryRaw`
                WITH produtos_ordenados AS (
                    SELECT
                        p.*,
                        ROW_NUMBER() OVER (
                            PARTITION BY
                                p.produto_nome,
                                p.medida_unidade,
                                p.id_ceasa
                            ORDER BY p.data DESC
                        ) AS rn
                    FROM ceasaTracker.produtos p
                    INNER JOIN ceasaTracker.ceasa c
                        ON c.id_ceasa = p.id_ceasa
                    WHERE p.active = TRUE
                    AND p.preco_medio > 0
                    AND c.active = 1

                    AND p.produto_nome = ${data.nome_produto}
                    AND p.medida_unidade = ${data.unidade_medida}
                    AND c.nome = ${data.nome_ceasa}

                    ${dateFilter}
                )

                SELECT
                    po.produto_nome,
                    po.tabela_nome,
                    po.preco_medio,
                    po.preco_minimo,
                    po.preco_maximo,
                    po.data,
                    po.medida_unidade,
                    c.nome AS nome_ceasa
                FROM produtos_ordenados po
                INNER JOIN ceasaTracker.ceasa c
                    ON c.id_ceasa = po.id_ceasa
                WHERE rn <= 500
                ORDER BY data ASC;
                `;

        const produtos = Object.values(
        result.reduce((acc: any, item: any) => {
            const key = `${item.nome_ceasa}_${item.produto_nome}_${item.tabela_nome}`;

            const data = item.data.toISOString().split('T')[0];

            if (!acc[key]) {
            acc[key] = {
                nome_ceasa: item.nome_ceasa,
                produto_nome: item.produto_nome,
                tabela_nome: item.tabela_nome,
                medida_unidade: item.medida_unidade,

                meta: {
                periodo: data.periodo_dias,
                total_pontos: 0,
                inicio: data,
                fim: data,
                },

                dados: [],
            };
            }

            const group = acc[key];

            group.dados.push({
            preco_medio: Number(item.preco_medio),
            preco_minimo: Number(item.preco_minimo),
            preco_maximo: Number(item.preco_maximo),
            data,
            });

            group.meta.total_pontos += 1;

            if (data < group.meta.inicio) group.meta.inicio = data;
            if (data > group.meta.fim) group.meta.fim = data;

            return acc;
        }, {})
        );

            return SuccessReturn({
                res: res,
                status: 200,
                msg: 'Dados coletados com sucesso.',
                data: produtos[0]
            });
        } catch (err) {
            return ErrorReturn({
                res: res,
                status: 500,
                msg: 'Erro interno do servidor.',
                error: err,
            });
        }
    }

    _chart_destaques = async (req: Request, res: Response) => {
        try {
            const redis = await connectRedis();
            const cached_destaques = await redis.get('ceasaTracker:destaques');
            const cached_destaques_produtos = await redis.get('ceasaTracker:destaques_produtos');

            if (!cached_destaques || !cached_destaques_produtos) {
                return ErrorReturn({
                    res: res,
                    status: 503,
                    msg: 'Cache ainda não disponível.',
                });
            }

            const destaques = JSON.parse(cached_destaques);
            const destaques_produtos = JSON.parse(cached_destaques_produtos);

            const payload = {
            metadata: {
                ...destaques.metadata,

                destaque_updated_at:
                destaques_produtos.metadata.updated_at,

                total_analisados_destaque:
                destaques_produtos.metadata.total_analisados,
            },

            destaques: {
                maiores_altas:
                destaques_produtos.maiores_altas,

                maiores_quedas:
                destaques_produtos.maiores_quedas,
            },

     
         };
            return SuccessReturn({
                msg: 'Dados destaque.',
                res,
                status: 200,
                data: payload,
            });
        } catch (err) {
            return ErrorReturn({
                res: res,
                status: 500,
                msg: 'Erro interno do servidor.',
                error: err,
            });
        }
    }

}
export default new Dashboard();