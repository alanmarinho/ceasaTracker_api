import Prisma from '@tools/prisma';

import { connectRedis } from '@utils/redis';

const CACHE_KEY = 'ceasaTracker:destaques';
const CACHE_KEY_PRODUTOS = 'ceasaTracker:destaques_produtos';

export async function atualizarDestaquesCache() {
  const redis = await connectRedis();

  console.log('Atualizando destaques...');

  const [
    totalProdutosAtivos,
    totalCeasas,
    totalTabelas,
  ] = await Promise.all([
    Prisma.produtos.count({
      where: { active: true },
    }),

    Prisma.ceasa.count({
      where: { active: true },
    }),

    Prisma.tabela.count(),
  ]);

  const result: any[] = await Prisma.$queryRaw`
    WITH produtos_validos AS (
        SELECT
            p.produto_nome,
            p.medida_unidade,
            p.id_ceasa,
            COUNT(*) AS total_registros
        FROM ceasaTracker.produtos p
        join ceasaTracker.ceasa c
        WHERE p.active = TRUE
          AND p.preco_medio > 0
          AND c.active = 1
        GROUP BY
            produto_nome,
            medida_unidade,
            id_ceasa
        HAVING COUNT(*) >= 50
    ),

    produtos_aleatorios AS (
        SELECT
            produto_nome,
            medida_unidade,
            id_ceasa
        FROM produtos_validos
        ORDER BY RAND()
        LIMIT 5
    ),

    produtos_ordenados AS (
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
        INNER JOIN produtos_aleatorios pa
            ON p.produto_nome = pa.produto_nome
          AND p.medida_unidade = pa.medida_unidade
          AND p.id_ceasa = pa.id_ceasa
        WHERE p.active = TRUE
          AND p.preco_medio > 0
    )

    SELECT po.produto_nome, po.tabela_nome, po.preco_medio, po.data,po.medida_unidade, c.nome as nome_ceasa FROM produtos_ordenados po
    join ceasaTracker.ceasa c on c.id_ceasa = po.id_ceasa
    WHERE rn <= 50
    ORDER BY
        produto_nome,
        data ASC;
  `;

  const produtos = Object.values(
    result.reduce((acc: any, item: any) => {
      const key = `${item.nome_ceasa}_${item.produto_nome}_${item.tabela_nome}`;

      if (!acc[key]) {
        acc[key] = {
          nome_ceasa: item.nome_ceasa,
          produto_nome: item.produto_nome,
          tabela_nome: item.tabela_nome,
          medida_unidade: item.medida_unidade,
          dados: [],
        };
      }

      acc[key].dados.push({
        preco_medio: Number(item.preco_medio),
        data: item.data.toISOString().split('T')[0],
      });

      return acc;
    }, {})
  );

  const statsSemana: any[] = await Prisma.$queryRaw`
    SELECT
      COUNT(*) AS total_coletas_7d,

      COUNT(
        DISTINCT CONCAT(
          produto_nome,
          '_',
          medida_unidade,
          '_',
          id_ceasa
        )
      ) AS produtos_unicos_7d,

      COUNT(DISTINCT id_ceasa) AS ceasas_ativas_7d

    FROM ceasaTracker.produtos
    WHERE active = TRUE
      AND preco_medio > 0
      AND data >= NOW() - INTERVAL 7 DAY
  `;
  const semana = statsSemana[0];

  const payload = {
    metadata: {
      total_coletas: totalProdutosAtivos,
      total_ceasas: totalCeasas,
      total_tabelas: totalTabelas,
      total_coletas_7d: semana.total_coletas_7d,
      total_produtos_monitorados: semana.produtos_unicos_7d,
      updated_at: new Date(),
    },
    produtos,
  };

  await redis.set(CACHE_KEY, JSON.stringify(safeJson(payload)));
}

export async function atualizarDestaquesProdutosCache() {
  const redis = await connectRedis();

  console.log("Atualizando produtos destaque...");

  const result: any[] = await Prisma.$queryRaw`
    WITH produtos_filtrados AS (
        SELECT
            p.produto_nome,
            p.medida_unidade,
            p.id_ceasa,
            c.nome AS nome_ceasa,
            p.tabela_nome,
            p.preco_medio,
            p.data

        FROM ceasaTracker.produtos p

        INNER JOIN ceasaTracker.ceasa c
            ON c.id_ceasa = p.id_ceasa

        WHERE
            p.active = TRUE
            AND c.active = 1
            AND p.preco_medio > 0
    ),

    produtos_ordenados AS (
        SELECT
            *,

            ROW_NUMBER() OVER (
                PARTITION BY
                    produto_nome,
                    medida_unidade,
                    id_ceasa
                ORDER BY data DESC
            ) AS rn

        FROM produtos_filtrados
    ),

    grupo_recente AS (
        SELECT
            produto_nome,
            medida_unidade,
            id_ceasa,
            nome_ceasa,
            tabela_nome,

            AVG(preco_medio) AS media_recente,
            COUNT(*) AS qtd_recente,
            STDDEV(preco_medio) AS volatilidade_recente,

            MAX(data) AS data_recente_fim

        FROM produtos_ordenados

        WHERE rn BETWEEN 1 AND 3

        GROUP BY
            produto_nome,
            medida_unidade,
            id_ceasa,
            nome_ceasa,
            tabela_nome
    ),

    grupo_anterior AS (
        SELECT
            produto_nome,
            medida_unidade,
            id_ceasa,

            AVG(preco_medio) AS media_anterior,
            COUNT(*) AS qtd_anterior,
            STDDEV(preco_medio) AS volatilidade_anterior,

            MIN(data) AS data_anterior_inicio

        FROM produtos_ordenados

        WHERE rn BETWEEN 4 AND 6

        GROUP BY
            produto_nome,
            medida_unidade,
            id_ceasa
    ),

    estatisticas AS (
        SELECT
            r.produto_nome,
            r.medida_unidade,
            r.id_ceasa,
            r.nome_ceasa,
            r.tabela_nome,

            r.data_recente_fim as data_fim,
            a.data_anterior_inicio as data_inicio,

            ROUND(a.media_anterior, 2) AS media_anterior,
            ROUND(r.media_recente, 2) AS media_recente,

            CAST(
                r.qtd_recente + a.qtd_anterior
            AS UNSIGNED) AS qtd_registros,

            ROUND(
                (
                    (r.media_recente - a.media_anterior)
                    / a.media_anterior
                ) * 100,
                2
            ) AS variacao_percentual,

            ROUND(
                (
                    (
                        (r.media_recente - a.media_anterior)
                        / a.media_anterior
                    ) * 100
                )
                * LOG(r.media_recente + 1)
                * LOG(r.qtd_recente + a.qtd_anterior + 1)
                /
                LOG(
                    (
                        COALESCE(r.volatilidade_recente, 1)
                        +
                        COALESCE(a.volatilidade_anterior, 1)
                    ) + 1
                ),
                2
            ) AS score

        FROM grupo_recente r

        INNER JOIN grupo_anterior a
            ON r.produto_nome = a.produto_nome
            AND r.medida_unidade = a.medida_unidade
            AND r.id_ceasa = a.id_ceasa

        WHERE
            a.media_anterior > 0

            -- segurança
            AND r.qtd_recente >= 3
            AND a.qtd_anterior >= 3

            -- evita produtos baratos
            AND r.media_recente >= 20

            -- evita spikes absurdos / OCR ruim
            AND ABS(
                (
                    (r.media_recente - a.media_anterior)
                    / a.media_anterior
                ) * 100
            ) <= 80
    )

    SELECT *
    FROM estatisticas
    ORDER BY score DESC;
  `;

  const maioresAltas = result
    .filter((item) => item.variacao_percentual > 0)
    .slice(0, 5);

  const maioresQuedas = [...result]
    .filter((item) => item.variacao_percentual < 0)
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);

  const payload = {
    metadata: {
      updated_at: new Date(),
      total_analisados: result.length,
    },

    maiores_altas: maioresAltas,

    maiores_quedas: maioresQuedas,
  };

  await redis.set(
    CACHE_KEY_PRODUTOS,
    JSON.stringify(safeJson(payload))
  );

  console.log("Produtos destaque atualizados.");
}

export function safeJson(data: any) {
  return JSON.parse(
    JSON.stringify(data, (_, value) =>
      typeof value === "bigint"
        ? Number(value)
        : value
    )
  );
}