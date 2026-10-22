<?php
/**
 * Relatório de uso do chat para a gestão.
 *
 *  - chat-relatorio (GET): quem usa o chat, quanto e quando (números por pessoa, sem o texto das
 *    mensagens). Supervisor vê só as pessoas do próprio setor; administrador vê todas e filtra por setor.
 *  - chat-consultar (POST): lê o CONTEÚDO das conversas de uma pessoa num período. Só administrador,
 *    com motivo obrigatório; toda consulta fica registrada na auditoria (quem, de quem, período e
 *    motivo). Mensagens que a pessoa apagou não existem mais e por isso não aparecem.
 */
declare(strict_types=1);

const RELATORIO_MAX_DIAS = 366;
const CONSULTA_MAX_MENSAGENS = 3000;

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
        'podeConsultar' => pode($eu['role'], 'chat:audit'),
    ]);
}

/** Lê as conversas de uma pessoa no período. Registra a consulta na auditoria ANTES de entregar. */
function chat_acao_consultar(): void
{
    $eu = exigir('chat:audit');
    $alvoId = campo('userId');
    $alvo = eh_uuid($alvoId) ? uma('SELECT id, nome FROM users WHERE id = ?', [$alvoId]) : null;
    if (!$alvo) {
        json(['erro' => 'Pessoa não encontrada.'], 404);
    }
    $motivo = trim((string) campo('motivo'));
    if (mb_strlen($motivo) < 10) {
        json(['erro' => 'Informe o motivo da consulta (pelo menos 10 caracteres).']);
    }
    if (mb_strlen($motivo) > 300) {
        json(['erro' => 'O motivo pode ter no máximo 300 caracteres.']);
    }
    [$ini, $fim, $de, $ate] = relatorio_periodo();

    $msgs = consultar(
        'SELECT m.id, m.conversation_id, m.created_at, m.conteudo, m.deleted_at, u.nome AS autor,
                (SELECT string_agg(a.nome_original, E\'\\n\' ORDER BY a.created_at) FROM message_attachments a WHERE a.message_id = m.id) AS anexos
           FROM messages m JOIN users u ON u.id = m.author_id
          WHERE m.created_at >= ?::timestamptz AND m.created_at < ?::timestamptz
            AND m.conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)
          ORDER BY m.conversation_id, m.id
          LIMIT ' . (CONSULTA_MAX_MENSAGENS + 1),
        [pg_data($ini), pg_data($fim), $alvo['id']],
    );
    $cortou = count($msgs) > CONSULTA_MAX_MENSAGENS;
    $msgs = array_slice($msgs, 0, CONSULTA_MAX_MENSAGENS);

    $porConversa = [];
    foreach ($msgs as $m) {
        $porConversa[$m['conversation_id']][] = $m;
    }
    $conversas = [];
    foreach ($porConversa as $cid => $lista) {
        $c = uma('SELECT tipo, nome FROM conversations WHERE id = ?', [$cid]);
        $participantes = array_column(consultar(
            'SELECT u.nome FROM conversation_members cm JOIN users u ON u.id = cm.user_id WHERE cm.conversation_id = ? ORDER BY u.nome LIMIT 50',
            [$cid],
        ), 'nome');
        $conversas[] = [
            'id' => $cid,
            'tipo' => $c['tipo'],
            'nome' => $c['tipo'] === 'GROUP' ? $c['nome'] : implode(' e ', array_slice($participantes, 0, 2)),
            'participantes' => $participantes,
            'mensagens' => array_map(fn ($m) => [
                'autor' => $m['autor'],
                'quando' => iso($m['created_at']),
                'texto' => $m['deleted_at'] ? null : $m['conteudo'],
                'apagada' => $m['deleted_at'] !== null,
                'anexos' => $m['anexos'] ? explode("\n", (string) $m['anexos']) : [],
            ], $lista),
        ];
    }
    usort($conversas, fn ($a, $b) => strcmp($b['mensagens'][count($b['mensagens']) - 1]['quando'], $a['mensagens'][count($a['mensagens']) - 1]['quando']));

    // Fica registrado quem leu as conversas de quem, de que período e por quê.
    auditar($eu['id'], 'CONSULTAR', 'Conversas do chat', $alvo['id'], null, [
        'nome' => $alvo['nome'],
        'periodo' => "$de a $ate",
        'motivo' => $motivo,
        'conversas' => count($conversas),
        'mensagens' => count($msgs),
    ]);
    json(['pessoa' => $alvo['nome'], 'periodo' => ['de' => $de, 'ate' => $ate], 'conversas' => $conversas, 'cortou' => $cortou, 'limite' => CONSULTA_MAX_MENSAGENS]);
}
