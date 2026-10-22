<?php
/**
 * Relatório de uso do chat para a gestão.
 *
 *  - chat-relatorio (GET): quem usa o chat, quanto e quando (números por pessoa, sem o texto das
 *    mensagens). Supervisor vê só as pessoas do próprio setor; administrador vê todas e filtra por setor.
 * Só números: o conteúdo das conversas nunca é lido nem exibido.
 */
declare(strict_types=1);

const RELATORIO_MAX_DIAS = 366;

/** Período em dias de Brasília (AAAA-MM-DD): devolve [início UTC, fim UTC (exclusivo), de, ate]. */
function relatorio_periodo(): array
{
    $sp = new DateTimeZone('America/Sao_Paulo');
    $hoje = new DateTimeImmutable('today', $sp);
    $de = (string) (param('de') ?? campo('de') ?? '');
    $ate = (string) (param('ate') ?? campo('ate') ?? '');
    $ate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $ate) ? $ate : $hoje->format('Y-m-d');
    $de = preg_match('/^\d{4}-\d{2}-\d{2}$/', $de) ? $de : $hoje->modify('-29 days')->format('Y-m-d');
    $ini = DateTimeImmutable::createFromFormat('!Y-m-d', $de, $sp);
    $fim = DateTimeImmutable::createFromFormat('!Y-m-d', $ate, $sp);
    if (!$ini || !$fim || $ini > $fim) {
        json(['erro' => 'O fim do período precisa ser depois do início.']);
    }
    if ($ini->diff($fim)->days > RELATORIO_MAX_DIAS) {
        json(['erro' => 'Escolha um período de no máximo ' . RELATORIO_MAX_DIAS . ' dias.']);
    }
    $utc = new DateTimeZone('UTC');
    return [$ini->setTimezone($utc), $fim->modify('+1 day')->setTimezone($utc), $de, $ate];
}

function chat_rota_relatorio(): void
{
    $eu = exigir('chat:report');
    [$ini, $fim, $de, $ate] = relatorio_periodo();

    // Quem entra no relatório: supervisor, só o próprio setor; administrador, todos (ou um setor).
    $onde = ["u.status = 'active'", 'u.anonymized_at IS NULL'];
    $p = [pg_data($ini), pg_data($fim)];
    $escopo = ['tipo' => 'todos', 'setor' => null];
    if ($eu['role'] !== 'ADMIN') {
        if ($eu['setor_id']) {
            $onde[] = 'u.setor_id = ?';
            $p[] = $eu['setor_id'];
            $escopo = ['tipo' => 'setor', 'setor' => $eu['setor_nome']];
        } else {
            $onde[] = 'u.id = ?';
            $p[] = $eu['id'];
            $escopo = ['tipo' => 'voce', 'setor' => null];
        }
    } else {
        $setor = param('setor');
        if ($setor !== null && $setor !== '') {
            if (!eh_uuid($setor)) {
                json(['erro' => 'Setor inválido.']);
            }
            $onde[] = 'u.setor_id = ?';
            $p[] = $setor;
            $escopo = ['tipo' => 'setor', 'setor' => uma('SELECT nome FROM setores WHERE id = ?', [$setor])['nome'] ?? null];
        }
    }
    $filtro = implode(' AND ', $onde);

    $linhas = consultar(
        "WITH msgs AS (
            SELECT m.author_id, m.conversation_id, m.created_at, c.tipo,
                   (SELECT count(*) FROM message_attachments a WHERE a.message_id = m.id) AS anexos
              FROM messages m JOIN conversations c ON c.id = m.conversation_id
             WHERE m.created_at >= ?::timestamptz AND m.created_at < ?::timestamptz
         )
         SELECT u.id, u.nome, u.username, u.cargo, s.nome AS setor, u.last_login_at,
                count(g.conversation_id) AS mensagens,
                count(g.conversation_id) FILTER (WHERE g.tipo = 'DIRECT') AS diretas,
                count(g.conversation_id) FILTER (WHERE g.tipo = 'GROUP') AS grupos,
                count(DISTINCT g.conversation_id) AS conversas,
                COALESCE(sum(g.anexos), 0) AS anexos,
                count(DISTINCT (g.created_at AT TIME ZONE 'America/Sao_Paulo')::date) AS dias,
                min(g.created_at) AS primeira, max(g.created_at) AS ultima,
                (SELECT max(x.created_at) FROM messages x WHERE x.author_id = u.id) AS ultima_geral
           FROM users u
           LEFT JOIN setores s ON s.id = u.setor_id
           LEFT JOIN msgs g ON g.author_id = u.id
          WHERE $filtro
          GROUP BY u.id, s.nome
          ORDER BY mensagens DESC, u.nome
          LIMIT 1000",
        $p,
    );

    $pessoas = array_map(fn ($l) => [
        'id' => $l['id'],
        'nome' => $l['nome'],
        'username' => $l['username'],
        'cargo' => $l['cargo'],
        'setor' => $l['setor'],
        'mensagens' => (int) $l['mensagens'],
        'diretas' => (int) $l['diretas'],
        'grupos' => (int) $l['grupos'],
        'conversas' => (int) $l['conversas'],
        'anexos' => (int) $l['anexos'],
        'diasComUso' => (int) $l['dias'],
        'primeiraMensagem' => iso($l['primeira']),
        'ultimaNoPeriodo' => iso($l['ultima']),
        'ultimaMensagem' => iso($l['ultima_geral']),
        'ultimoAcesso' => iso($l['last_login_at']),
    ], $linhas);

    // Mensagens por dia (para o gráfico), no mesmo escopo.
    $pd = [pg_data($ini), pg_data($fim)];
    $ondeDia = ["m.created_at >= ?::timestamptz", "m.created_at < ?::timestamptz"];
    $filtroDia = implode(' AND ', array_slice($onde, 0));
    $porDia = consultar(
        "SELECT (m.created_at AT TIME ZONE 'America/Sao_Paulo')::date AS dia, count(*) AS n
           FROM messages m JOIN users u ON u.id = m.author_id
          WHERE " . implode(' AND ', $ondeDia) . " AND $filtroDia
          GROUP BY 1 ORDER BY 1",
        array_merge($pd, array_slice($p, 2)),
    );

    $ativas = count(array_filter($pessoas, fn ($x) => $x['mensagens'] > 0));
    json([
        'periodo' => ['de' => $de, 'ate' => $ate],
        'escopo' => $escopo,
        'resumo' => [
            'pessoas' => count($pessoas),
            'ativas' => $ativas,
            'semUso' => count($pessoas) - $ativas,
            'mensagens' => array_sum(array_column($pessoas, 'mensagens')),
            'anexos' => array_sum(array_column($pessoas, 'anexos')),
        ],
        'pessoas' => $pessoas,
        'porDia' => array_map(fn ($d) => ['dia' => $d['dia'], 'mensagens' => (int) $d['n']], $porDia),
        // Só o administrador vê todos os setores e filtra por um.
        'podeFiltrarSetor' => $eu['role'] === 'ADMIN',
    ]);
}
