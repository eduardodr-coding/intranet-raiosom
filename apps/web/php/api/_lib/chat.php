<?php
/**
 * Chat da intranet (conversas diretas e grupos) sobre as tabelas conversations, conversation_members,
 * messages e message_attachments. Sem servidor de tempo real: o navegador pergunta por novidades a
 * cada poucos segundos (chat-sync). Toda rota confere a sessão e a permissão chat:use, e só entrega
 * conversa de quem é participante (quem não é recebe "não encontrada", nunca "proibido").
 */
declare(strict_types=1);

const CHAT_PAGINA = 50;
const CHAT_MAX_TEXTO = 4000;
const CHAT_MAX_ARQUIVOS = 10;
const CHAT_MAX_BYTES = 25 * 1024 * 1024;
const CHAT_MAX_POR_MINUTO = 30;
const CHAT_MAX_GRUPO = 300;

function chat_cfg(string $chave, int $padrao): int
{
    return (int) (config()[$chave] ?? $padrao);
}

/** Iniciais para o avatar: "Maria da Silva" -> "MS". */
function chat_sigla(string $nome): string
{
    $partes = array_values(array_filter(preg_split('/\s+/', trim($nome)), fn ($p) => $p !== '' && !in_array(mb_strtolower($p), ['da', 'de', 'do', 'das', 'dos', 'e'], true)));
    if (!$partes) {
        return '?';
    }
    $a = mb_strtoupper(mb_substr($partes[0], 0, 1));
    return count($partes) === 1 ? $a : $a . mb_strtoupper(mb_substr($partes[count($partes) - 1], 0, 1));
}

function chat_id_param(string $nome = 'c'): string
{
    $v = param($nome) ?? campo($nome);
    if (!eh_uuid($v)) {
        json(['erro' => 'Conversa não encontrada.'], 404);
    }
    return $v;
}

/** Linha de participação de quem pediu; "não encontrada" se não participa. */
function chat_membro(string $conversaId, string $userId): array
{
    $m = uma('SELECT * FROM conversation_members WHERE conversation_id = ? AND user_id = ?', [$conversaId, $userId]);
    if (!$m) {
        json(['erro' => 'Conversa não encontrada.'], 404);
    }
    return $m;
}

function pg_uuids(array $ids): string
{
    return '{' . implode(',', array_filter($ids, 'eh_uuid')) . '}';
}

function chat_url_anexo(string $id): string
{
    return rtrim((string) config()['base'], '/') . '/api/?r=chat-arquivo&id=' . $id;
}

// ---------------------------------------------------------------------------------------------
// Conversas (lista da barra lateral)
// ---------------------------------------------------------------------------------------------

/**
 * Presença, como no WhatsApp: "online" é quem tem uma sessão aberta usada nos últimos 3 minutos (o
 * site renova a sessão a cada minuto enquanto está aberto, mesmo com a aba em segundo plano); "visto
 * por último" é o último uso de qualquer sessão da pessoa. Não grava nada novo: usa a tabela de sessões.
 *
 * @return array<string, array{online: bool, visto: ?string}> por id de usuário
 */
function chat_presencas(array $ids): array
{
    $ids = array_values(array_unique(array_filter($ids, 'eh_uuid')));
    if (!$ids) {
        return [];
    }
    $saida = [];
    foreach (consultar(
        "SELECT user_id, max(ultimo_uso_em) AS visto,
                bool_or(revogada_em IS NULL AND expira_em > now() AND ultimo_uso_em > now() - interval '3 minutes') AS online
           FROM sessoes WHERE user_id = ANY(?::uuid[]) GROUP BY user_id",
        [pg_uuids($ids)],
    ) as $r) {
        $saida[$r['user_id']] = ['online' => $r['online'] === true || $r['online'] === 't', 'visto' => iso($r['visto'])];
    }
    return $saida;
}

/** Campos de presença para o navegador: `presenca` só quando online (a bolinha verde) e `vistoEm`. */
function chat_campos_presenca(array $presencas, ?string $userId): array
{
    $p = $userId ? ($presencas[$userId] ?? null) : null;
    if (!$p) {
        return [];
    }
    return ($p['online'] ? ['presenca' => 'DISPONIVEL'] : []) + ($p['visto'] ? ['vistoEm' => $p['visto']] : []);
}

/** Resumos das conversas de quem pediu, da mais recente para a mais antiga. */
function chat_conversas(array $eu): array
{
    $uid = $eu['id'];
    $lista = consultar(
        "SELECT c.id, c.tipo, c.nome, c.avatar_key, c.last_message_at, c.created_at, m.last_read_at, m.role_no_grupo,
                (SELECT count(*) FROM messages x
                  WHERE x.conversation_id = c.id AND x.author_id <> :u AND x.deleted_at IS NULL
                    AND (m.last_read_at IS NULL OR x.created_at > m.last_read_at)) AS nao_lidas,
                (SELECT count(*) FROM conversation_members y WHERE y.conversation_id = c.id) AS membros
           FROM conversations c
           JOIN conversation_members m ON m.conversation_id = c.id AND m.user_id = :u
          ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.id DESC",
        ['u' => $uid],
    );
    if (!$lista) {
        return [];
    }
    $ids = pg_uuids(array_column($lista, 'id'));

    $ultimas = [];
    foreach (consultar(
        "SELECT DISTINCT ON (x.conversation_id) x.conversation_id, x.author_id, x.conteudo, x.created_at, u.nome AS autor_nome,
                (SELECT count(*) FROM message_attachments a WHERE a.message_id = x.id) AS anexos
           FROM messages x JOIN users u ON u.id = x.author_id
          WHERE x.conversation_id = ANY(?::uuid[]) AND x.deleted_at IS NULL
          ORDER BY x.conversation_id, x.created_at DESC, x.id DESC",
        [$ids],
    ) as $r) {
        $ultimas[$r['conversation_id']] = $r;
    }

    $pessoas = [];
    foreach (consultar(
        'SELECT * FROM (
            SELECT cm.conversation_id, u.id, u.nome, u.avatar_key, u.updated_at, u.cargo, s.nome AS setor,
                   row_number() OVER (PARTITION BY cm.conversation_id ORDER BY cm.joined_at, u.id) AS n
              FROM conversation_members cm JOIN users u ON u.id = cm.user_id LEFT JOIN setores s ON s.id = u.setor_id
             WHERE cm.conversation_id = ANY(?::uuid[])
         ) t WHERE n <= 3',
        [$ids],
    ) as $r) {
        $pessoas[$r['conversation_id']][] = $r;
    }

    // Presença só importa nas conversas diretas (a do outro participante).
    $outrosDiretos = [];
    foreach ($lista as $c) {
        if ($c['tipo'] === 'DIRECT') {
            foreach ($pessoas[$c['id']] ?? [] as $p) {
                if ($p['id'] !== $uid) {
                    $outrosDiretos[] = $p['id'];
                }
            }
        }
    }
    $presencas = chat_presencas($outrosDiretos);

    return array_map(function ($c) use ($uid, $ultimas, $pessoas, $presencas) {
        $outros = array_values(array_filter($pessoas[$c['id']] ?? [], fn ($p) => $p['id'] !== $uid));
        $direta = $c['tipo'] === 'DIRECT';
        $outro = $outros[0] ?? null;
        $nome = $direta ? ($outro['nome'] ?? 'Conversa') : (string) $c['nome'];
        $u = $ultimas[$c['id']] ?? null;
        $texto = '';
        if ($u) {
            $texto = $u['conteudo'] !== null && $u['conteudo'] !== '' ? $u['conteudo'] : ((int) $u['anexos'] > 1 ? $u['anexos'] . ' anexos' : 'Anexo');
        }
        return [
            'id' => $c['id'],
            'tipo' => $c['tipo'],
            'nome' => $nome,
            'sigla' => chat_sigla($nome),
            'subtitulo' => $direta ? ($outro['setor'] ?? $outro['cargo'] ?? null) : null,
            'avatarUrl' => $direta
                ? (!empty($outro['avatar_key']) ? url_arquivo('avatar', $outro['id'], $outro['updated_at']) : null)
                : chat_url_grupo($c['id'], $c['avatar_key']),
            'membros' => (int) $c['membros'],
            'souAdmin' => !$direta && $c['role_no_grupo'] === 'OWNER',
            'ultimaMensagem' => $u ? [
                'autorId' => $u['author_id'],
                'autorNome' => $u['autor_nome'],
                'texto' => mb_substr((string) $texto, 0, 160),
                'createdAt' => iso($u['created_at']),
            ] : null,
            'naoLidas' => (int) $c['nao_lidas'],
            'membrosPreview' => $direta ? [] : array_map(fn ($p) => ['nome' => $p['nome'], 'sigla' => chat_sigla($p['nome'])], array_slice($pessoas[$c['id']] ?? [], 0, 2)),
        ] + ($direta ? chat_campos_presenca($presencas, $outro['id'] ?? null) : []);
    }, $lista);
}

/** Foto do grupo (null se não tem). A chave muda a cada troca, então serve de versão para o cache. */
function chat_url_grupo(string $conversaId, ?string $chave): ?string
{
    if (!$chave) {
        return null;
    }
    return rtrim((string) config()['base'], '/') . '/api/?r=arquivo&tipo=grupo&id=' . $conversaId . '&v=' . substr($chave, -12);
}

/**
 * Participantes. `admin` = administrador DESTE grupo (role_no_grupo OWNER), que nada tem a ver com
 * o perfil de Administrador da intranet. Administradores primeiro, depois por nome.
 */
function chat_membros(string $conversaId): array
{
    $lista = consultar(
        'SELECT u.id, u.nome, u.cargo, u.avatar_key, u.updated_at, s.nome AS setor, cm.role_no_grupo
           FROM conversation_members cm JOIN users u ON u.id = cm.user_id LEFT JOIN setores s ON s.id = u.setor_id
          WHERE cm.conversation_id = ? ORDER BY (cm.role_no_grupo = \'OWNER\') DESC, u.nome LIMIT 400',
        [$conversaId],
    );
    $presencas = chat_presencas(array_column($lista, 'id'));
    return array_map(fn ($p) => [
        'id' => $p['id'],
        'nome' => $p['nome'],
        'setor' => $p['setor'],
        'cargo' => $p['cargo'],
        'avatarUrl' => $p['avatar_key'] ? url_arquivo('avatar', $p['id'], $p['updated_at']) : null,
        'admin' => $p['role_no_grupo'] === 'OWNER',
    ] + chat_campos_presenca($presencas, $p['id']), $lista);
}

/**
 * "Assinatura" da lista de participantes (quem está, quem é administrador, nome e foto de cada um).
 * O navegador manda a que já tem; só quando mudou o servidor reenvia a lista, e assim entrada,
 * saída, promoção e troca de foto aparecem para todos sem recarregar e sem pesar a consulta.
 */
function chat_assinatura_membros(string $conversaId): string
{
    $r = uma(
        "SELECT md5(COALESCE(string_agg(cm.user_id::text || cm.role_no_grupo::text || u.nome || COALESCE(u.avatar_key, '') || COALESCE(u.cargo, ''), '|' ORDER BY cm.user_id), '')) AS a
           FROM conversation_members cm JOIN users u ON u.id = cm.user_id WHERE cm.conversation_id = ?",
        [$conversaId],
    );
    return (string) ($r['a'] ?? '');
}

// ---------------------------------------------------------------------------------------------
// Mensagens
// ---------------------------------------------------------------------------------------------

/**
 * Até quando quem escreveu pode editar ou apagar. Não há prazo: o autor altera a própria mensagem
 * quando quiser (a tela só precisa de uma data no futuro para mostrar Editar/Excluir).
 */
function chat_prazo(string $criadaEm): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('UTC')))->modify('+10 years')->format('Y-m-d\TH:i:s.v\Z');
}

/** Quando todos os OUTROS participantes já tinham aberto a conversa (null = alguém ainda não abriu). */
function chat_lido_ate(string $conversaId, string $userId): ?string
{
    $r = uma(
        'SELECT min(last_read_at) AS ate, bool_or(last_read_at IS NULL) AS algum_nulo
           FROM conversation_members WHERE conversation_id = ? AND user_id <> ?',
        [$conversaId, $userId],
    );
    return ($r && !$r['algum_nulo'] && $r['ate']) ? $r['ate'] : null;
}

/** @param array[] $linhas linhas de messages + autor_nome */
function chat_dto_mensagens(array $linhas, string $euId, ?string $lidoAte): array
{
    if (!$linhas) {
        return [];
    }
    $anexos = [];
    foreach (consultar(
        'SELECT * FROM message_attachments WHERE message_id = ANY(?::bigint[]) ORDER BY created_at, id',
        ['{' . implode(',', array_map('intval', array_column($linhas, 'id'))) . '}'],
    ) as $a) {
        $imagem = str_starts_with($a['mime'], 'image/');
        $url = chat_url_anexo($a['id']);
        $anexos[$a['message_id']][] = [
            'id' => $a['id'],
            'nome' => $a['nome_original'],
            'mime' => $a['mime'],
            'tamanhoBytes' => (int) $a['tamanho_bytes'],
            'thumbUrl' => $imagem ? $url : null,
            'width' => $a['width'] !== null ? (int) $a['width'] : null,
            'height' => $a['height'] !== null ? (int) $a['height'] : null,
            'url' => $url,
        ];
    }
    // Mensagens respondidas (citação): autor e um trecho do texto ou o nome do anexo.
    $citadas = [];
    $idsCitados = array_values(array_unique(array_filter(array_map(fn ($m) => $m['reply_to_id'] ?? null, $linhas))));
    if ($idsCitados) {
        foreach (consultar(
            "SELECT r.id, r.author_id, r.conteudo, r.deleted_at, u.nome AS autor_nome,
                    (SELECT a.nome_original FROM message_attachments a WHERE a.message_id = r.id ORDER BY a.created_at, a.id LIMIT 1) AS anexo,
                    (SELECT count(*) FROM message_attachments a WHERE a.message_id = r.id) AS anexos
               FROM messages r JOIN users u ON u.id = r.author_id
              WHERE r.id = ANY(?::bigint[])",
            ['{' . implode(',', array_map('intval', $idsCitados)) . '}'],
        ) as $r) {
            $texto = trim((string) $r['conteudo']);
            if ($r['deleted_at'] !== null) {
                $trecho = 'Mensagem apagada';
            } elseif ($texto !== '') {
                $trecho = mb_strlen($texto) > 120 ? mb_substr($texto, 0, 120) . '…' : $texto;
            } else {
                $trecho = (int) $r['anexos'] > 1 ? '📎 ' . $r['anexos'] . ' anexos' : '📎 ' . $r['anexo'];
            }
            $citadas[(string) $r['id']] = ['id' => (string) $r['id'], 'autorId' => $r['author_id'], 'autorNome' => $r['autor_nome'], 'trecho' => $trecho];
        }
    }
    return array_map(function ($m) use ($anexos, $euId, $lidoAte, $citadas) {
        $minha = $m['author_id'] === $euId;
        $apagada = $m['deleted_at'] !== null;
        $dto = [
            'id' => (string) $m['id'],
            'clientId' => $m['client_id'],
            'autor' => [
                'id' => $m['author_id'],
                'nome' => $m['autor_nome'],
                'avatarUrl' => !empty($m['autor_avatar_key']) ? url_arquivo('avatar', $m['author_id'], $m['autor_atualizado_em']) : null,
            ],
            'conteudo' => $apagada ? null : $m['conteudo'],
            'createdAt' => iso($m['created_at']),
            'editedAt' => iso($m['edited_at']),
            'deletedAt' => iso($m['deleted_at']),
            'anexos' => $apagada ? [] : ($anexos[$m['id']] ?? []),
        ];
        if (!empty($m['reply_to_id'])) {
            $rid = (string) $m['reply_to_id'];
            // A original pode ter sido apagada (de vez) ou ter saído pelo prazo de guarda.
            $dto['respostaA'] = $citadas[$rid] ?? ['id' => $rid, 'autorNome' => '', 'trecho' => 'Mensagem apagada'];
        }
        if ($minha) {
            $dto['entrega'] = ($lidoAte !== null && new DateTimeImmutable($m['created_at']) <= new DateTimeImmutable($lidoAte)) ? 'LIDA' : 'ENVIADA';
            if (!$apagada) {
                $dto['editavelAte'] = chat_prazo($m['created_at']);
            }
        }
        return $dto;
    }, $linhas);
}

const CHAT_SQL_MSG = 'SELECT mg.*, u.nome AS autor_nome, u.avatar_key AS autor_avatar_key, u.updated_at AS autor_atualizado_em FROM messages mg JOIN users u ON u.id = mg.author_id';

/** Últimas mensagens (ou as anteriores a `$antes`), em ordem cronológica. */
function chat_historico(string $conversaId, string $euId, ?int $antes = null): array
{
    // O navegador pode pedir páginas menores (nunca maiores que CHAT_PAGINA).
    $pagina = min(CHAT_PAGINA, max(1, (int) (param('limite') ?? CHAT_PAGINA)));
    $linhas = consultar(
        CHAT_SQL_MSG . ' WHERE mg.conversation_id = ?' . ($antes ? ' AND mg.id < ?' : '') . ' ORDER BY mg.id DESC LIMIT ' . ($pagina + 1),
        $antes ? [$conversaId, $antes] : [$conversaId],
    );
    $temMais = count($linhas) > $pagina;
    $linhas = array_reverse(array_slice($linhas, 0, $pagina));
    return ['mensagens' => chat_dto_mensagens($linhas, $euId, chat_lido_ate($conversaId, $euId)), 'temMais' => $temMais];
}

function chat_marcar_lida(string $conversaId, string $userId): void
{
    executar('UPDATE conversation_members SET last_read_at = now() WHERE conversation_id = ? AND user_id = ?', [$conversaId, $userId]);
}

// ---------------------------------------------------------------------------------------------
// Rotas de leitura
// ---------------------------------------------------------------------------------------------

/**
 * O que o navegador pergunta de tempos em tempos: lista de conversas (com não lidas) e, se uma
 * conversa está aberta, as mensagens novas ou alteradas desde a última vez.
 */
function chat_rota_sync(): void
{
    $eu = exigir('chat:use');
    $agora = uma('SELECT now() AS t')['t'];
    $saida = ['agora' => iso($agora), 'conversas' => chat_conversas($eu)];
    $saida['naoLidas'] = array_sum(array_column($saida['conversas'], 'naoLidas'));

    $c = param('c');
    if ($c !== null && $c !== '') {
        $cid = chat_id_param();
        chat_membro($cid, $eu['id']);
        $lido = chat_lido_ate($cid, $eu['id']);
        $desde = param('desde');
        if ($desde === null || $desde === '') {
            $h = chat_historico($cid, $eu['id']);
            $saida += ['mensagens' => $h['mensagens'], 'temMais' => $h['temMais'], 'inicial' => true, 'membros' => chat_membros($cid), 'mv' => chat_assinatura_membros($cid)];
        } else {
            $d = (new DateTimeImmutable($desde))->modify('-3 seconds');
            $linhas = consultar(
                CHAT_SQL_MSG . ' WHERE mg.conversation_id = ?
                   AND GREATEST(mg.created_at, COALESCE(mg.edited_at, mg.created_at), COALESCE(mg.deleted_at, mg.created_at)) > ?::timestamptz
                 ORDER BY mg.id LIMIT 200',
                [$cid, pg_data($d)],
            );
            $saida += ['mensagens' => chat_dto_mensagens($linhas, $eu['id'], $lido), 'inicial' => false];
            // Mensagem apagada some do banco e não aparece em "alteradas": a tela precisa saber
            // quais ainda existem entre as mais recentes para tirar as que sumiram.
            $ids = array_map('intval', array_column(
                consultar('SELECT id FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 200', [$cid]),
                'id',
            ));
            // Entrada, saída, promoção ou troca de foto de alguém: reenvia a lista de participantes.
            $mv = chat_assinatura_membros($cid);
            if ($mv !== (param('mv') ?? '')) {
                $saida['membros'] = chat_membros($cid);
            }
            $saida['mv'] = $mv;
            $saida['existentes'] = [
                'ids' => $ids,
                'de' => count($ids) < 200 ? 0 : min($ids),
                'ate' => $ids ? max($ids) : 0,
            ];
        }
        $saida['lidoAte'] = iso($lido);
    }
    json($saida);
}

function chat_rota_historico(): void
{
    $eu = exigir('chat:use');
    $cid = chat_id_param();
    chat_membro($cid, $eu['id']);
    $antes = (int) (param('antes') ?? 0);
    json(chat_historico($cid, $eu['id'], $antes > 0 ? $antes : null));
}

/** Pessoas com quem se pode conversar (todas as ativas, menos eu). */
function chat_rota_pessoas(): void
{
    $eu = exigir('chat:use');
    $lista = consultar(
        "SELECT u.id, u.nome, u.cargo, u.avatar_key, u.updated_at, s.nome AS setor_nome
           FROM users u LEFT JOIN setores s ON s.id = u.setor_id
          WHERE u.status = 'active' AND u.anonymized_at IS NULL AND u.id <> ? ORDER BY u.nome",
        [$eu['id']],
    );
    $presencas = chat_presencas(array_column($lista, 'id'));
    json(array_map(fn ($p) => [
        'id' => $p['id'],
        'nome' => $p['nome'],
        'setor' => $p['setor_nome'],
        'cargo' => $p['cargo'],
        'avatarUrl' => $p['avatar_key'] ? url_arquivo('avatar', $p['id'], $p['updated_at']) : null,
    ] + chat_campos_presenca($presencas, $p['id']), $lista));
}

// ---------------------------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------------------------

function chat_acao_lido(): void
{
    $eu = exigir('chat:use');
    $cid = chat_id_param();
    chat_membro($cid, $eu['id']);
    chat_marcar_lida($cid, $eu['id']);
    json(['ok' => true]);
}

function chat_acao_direta(): void
{
    $eu = exigir('chat:use');
    $outroId = campo('userId');
    if (!eh_uuid($outroId) || $outroId === $eu['id']) {
        json(['erro' => 'Escolha outra pessoa.']);
    }
    $outro = uma("SELECT id FROM users WHERE id = ? AND status = 'active' AND anonymized_at IS NULL", [$outroId]);
    if (!$outro) {
        json(['erro' => 'Essa pessoa não está disponível.']);
    }
    $par = [$eu['id'], $outroId];
    sort($par);
    $chave = implode(':', $par);
    $existente = uma('SELECT id FROM conversations WHERE direct_key = ?', [$chave]);
    if ($existente) {
        json(['id' => $existente['id']]);
    }
    $id = uuid7();
    try {
        db()->beginTransaction();
        executar(
            "INSERT INTO conversations (id, tipo, direct_key, created_by) VALUES (?, 'DIRECT', ?, ?)",
            [$id, $chave, $eu['id']],
        );
        foreach ($par as $u) {
            executar("INSERT INTO conversation_members (conversation_id, user_id, role_no_grupo, last_read_at) VALUES (?, ?, 'MEMBER', now())", [$id, $u]);
        }
        db()->commit();
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        if (eh_unico($e)) {
            // Alguém abriu a mesma conversa ao mesmo tempo.
            json(['id' => uma('SELECT id FROM conversations WHERE direct_key = ?', [$chave])['id']]);
        }
        throw $e;
    }
    json(['id' => $id]);
}

function chat_acao_grupo(): void
{
    $eu = exigir('chat:group:create');
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 2, 80, 'Dê um nome ao grupo');
    $v->responderSeFalhou();
    $membros = array_values(array_filter((array) (corpo_json()['memberIds'] ?? []), 'eh_uuid'));
    $setores = array_values(array_filter((array) (corpo_json()['setorIds'] ?? []), 'eh_uuid'));
    if (!$membros && !$setores) {
        json(['erro' => 'Adicione ao menos um membro ou setor.']);
    }
    $ids = array_column(consultar(
        "SELECT id FROM users WHERE status = 'active' AND anonymized_at IS NULL
            AND (id = ANY(?::uuid[]) OR setor_id = ANY(?::uuid[]))",
        [pg_uuids($membros), pg_uuids($setores)],
    ), 'id');
    $ids = array_values(array_unique(array_merge([$eu['id']], $ids)));
    if (count($ids) > CHAT_MAX_GRUPO) {
        json(['erro' => 'O grupo pode ter no máximo ' . CHAT_MAX_GRUPO . ' pessoas.']);
    }
    if (count($ids) < 2) {
        json(['erro' => 'Escolha ao menos mais uma pessoa.']);
    }
    $id = uuid7();
    db()->beginTransaction();
    try {
        executar("INSERT INTO conversations (id, tipo, nome, created_by) VALUES (?, 'GROUP', ?, ?)", [$id, $nome, $eu['id']]);
        foreach ($ids as $u) {
            executar(
                "INSERT INTO conversation_members (conversation_id, user_id, role_no_grupo, last_read_at) VALUES (?, ?, ?::group_role, ?)",
                [$id, $u, $u === $eu['id'] ? 'OWNER' : 'MEMBER', $u === $eu['id'] ? agora_iso() : null],
            );
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
    auditar($eu['id'], 'CRIAR', 'Grupo de chat', $id, null, ['nome' => $nome, 'membros' => count($ids)]);
    json(['id' => $id]);
}

function chat_acao_enviar(): void
{
    $eu = exigir('chat:use');
    $cid = chat_id_param();
    chat_membro($cid, $eu['id']);
    $clientId = campo('clientId');
    if (!eh_uuid($clientId)) {
        json(['erro' => 'Mensagem inválida.']);
    }
    // Reenvio (queda de rede): devolve a mensagem que já foi gravada, sem duplicar.
    $ja = uma(CHAT_SQL_MSG . ' WHERE mg.author_id = ? AND mg.client_id = ?', [$eu['id'], $clientId]);
    if ($ja) {
        json(['mensagem' => chat_dto_mensagens([$ja], $eu['id'], chat_lido_ate($ja['conversation_id'], $eu['id']))[0]]);
    }
    $texto = trim((string) campo('conteudo'));
    if (mb_strlen($texto) > CHAT_MAX_TEXTO) {
        json(['erro' => 'A mensagem passa de ' . CHAT_MAX_TEXTO . ' caracteres.']);
    }
    $arquivos = chat_arquivos_enviados();
    if ($texto === '' && !$arquivos) {
        json(['erro' => 'A mensagem está vazia.']);
    }
    $recentes = (int) uma("SELECT count(*) AS n FROM messages WHERE author_id = ? AND created_at > now() - interval '1 minute'", [$eu['id']])['n'];
    if ($recentes >= CHAT_MAX_POR_MINUTO) {
        json(['erro' => 'Você está enviando mensagens rápido demais. Espere um instante.']);
    }
    // Valida e guarda os arquivos antes de gravar a mensagem.
    $salvos = [];
    foreach ($arquivos as $a) {
        $r = chat_guardar_arquivo($a);
        if (isset($r['erro'])) {
            foreach ($salvos as $s) {
                remover_arquivo($s['chave']);
            }
            json(['erro' => $r['erro']]);
        }
        $salvos[] = $r;
    }
    // Resposta (citação): só de uma mensagem DESTA conversa.
    $respostaA = (string) (campo('respostaA') ?? '');
    $respostaA = ctype_digit($respostaA)
        ? (uma('SELECT id FROM messages WHERE id = ? AND conversation_id = ?', [(int) $respostaA, $cid])['id'] ?? null)
        : null;
    db()->beginTransaction();
    try {
        $m = $respostaA !== null
            ? uma(
                'INSERT INTO messages (conversation_id, author_id, client_id, conteudo, reply_to_id) VALUES (?, ?, ?, ?, ?) RETURNING id',
                [$cid, $eu['id'], $clientId, $texto === '' ? null : $texto, (int) $respostaA],
            )
            : uma(
                'INSERT INTO messages (conversation_id, author_id, client_id, conteudo) VALUES (?, ?, ?, ?) RETURNING id',
                [$cid, $eu['id'], $clientId, $texto === '' ? null : $texto],
            );
        foreach ($salvos as $s) {
            executar(
                'INSERT INTO message_attachments (id, message_id, object_key, nome_original, mime, tamanho_bytes, width, height)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [uuid7(), $m['id'], $s['chave'], $s['nome'], $s['mime'], $s['tamanho'], $s['largura'], $s['altura']],
            );
        }
        executar('UPDATE conversations SET last_message_at = now() WHERE id = ?', [$cid]);
        executar('UPDATE conversation_members SET last_read_at = now() WHERE conversation_id = ? AND user_id = ?', [$cid, $eu['id']]);
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        foreach ($salvos as $s) {
            remover_arquivo($s['chave']);
        }
        throw $e;
    }
    if (random_int(1, 100) === 1) {
        chat_limpar_antigas();
    }
    $linha = uma(CHAT_SQL_MSG . ' WHERE mg.id = ?', [$m['id']]);
    json(['mensagem' => chat_dto_mensagens([$linha], $eu['id'], chat_lido_ate($cid, $eu['id']))[0]]);
}

/** A mensagem de quem pediu (só o autor altera a própria). */
function chat_minha_mensagem(array $eu): array
{
    $id = (int) (campo('id') ?? 0);
    $m = $id > 0 ? uma('SELECT * FROM messages WHERE id = ?', [$id]) : null;
    if (!$m || $m['author_id'] !== $eu['id'] || $m['deleted_at'] !== null) {
        json(['erro' => 'Mensagem não encontrada.'], 404);
    }
    chat_membro($m['conversation_id'], $eu['id']);
    return $m;
}

function chat_acao_editar(): void
{
    $eu = exigir('chat:use');
    $m = chat_minha_mensagem($eu);
    $texto = trim((string) campo('conteudo'));
    if ($texto === '' || mb_strlen($texto) > CHAT_MAX_TEXTO) {
        json(['erro' => 'Escreva a mensagem (até ' . CHAT_MAX_TEXTO . ' caracteres).']);
    }
    executar('UPDATE messages SET conteudo = ?, edited_at = now() WHERE id = ?', [$texto, $m['id']]);
    $linha = uma(CHAT_SQL_MSG . ' WHERE mg.id = ?', [$m['id']]);
    json(['mensagem' => chat_dto_mensagens([$linha], $eu['id'], chat_lido_ate($m['conversation_id'], $eu['id']))[0]]);
}

function chat_acao_apagar(): void
{
    $eu = exigir('chat:use');
    $m = chat_minha_mensagem($eu);
    foreach (consultar('SELECT object_key FROM message_attachments WHERE message_id = ?', [$m['id']]) as $a) {
        remover_arquivo($a['object_key']);
    }
    // Apaga de vez: a linha some do banco, sem "mensagem apagada" nem registro da exclusão.
    executar('DELETE FROM message_attachments WHERE message_id = ?', [$m['id']]);
    executar('DELETE FROM messages WHERE id = ?', [$m['id']]);
    json(['ok' => true]);
}

/** Apaga o que passou do prazo de guarda (padrão 180 dias), em lotes. */
function chat_limpar_antigas(): void
{
    $dias = chat_cfg('chat_retencao_dias', 180);
    foreach (consultar(
        "SELECT a.object_key FROM message_attachments a JOIN messages m ON m.id = a.message_id
          WHERE m.created_at < now() - (? || ' days')::interval LIMIT 500",
        [(string) $dias],
    ) as $a) {
        remover_arquivo($a['object_key']);
    }
    executar("DELETE FROM messages WHERE id IN (SELECT id FROM messages WHERE created_at < now() - (? || ' days')::interval LIMIT 2000)", [(string) $dias]);
    // Restos do modelo antigo (exclusão que só marcava a mensagem): saem de vez.
    executar('DELETE FROM messages WHERE id IN (SELECT id FROM messages WHERE deleted_at IS NOT NULL LIMIT 2000)');
}

// ---------------------------------------------------------------------------------------------
// Anexos
// ---------------------------------------------------------------------------------------------

/** Arquivos do upload, em lista simples (o navegador manda arquivos[]). */
function chat_arquivos_enviados(): array
{
    $f = $_FILES['arquivos'] ?? null;
    if (!$f) {
        return [];
    }
    $lista = [];
    $n = is_array($f['name']) ? count($f['name']) : 1;
    for ($i = 0; $i < $n; $i++) {
        $get = fn ($k) => is_array($f[$k]) ? $f[$k][$i] : $f[$k];
        if ($get('error') === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        $lista[] = ['nome' => (string) $get('name'), 'tmp' => (string) $get('tmp_name'), 'erro' => (int) $get('error'), 'tamanho' => (int) $get('size')];
    }
    if (count($lista) > CHAT_MAX_ARQUIVOS) {
        json(['erro' => 'No máximo ' . CHAT_MAX_ARQUIVOS . ' arquivos por mensagem.']);
    }
    return $lista;
}

/** Tipo pelo CONTEÚDO (nunca pelo que o navegador diz) e pela extensão, só para os formatos permitidos. */
function chat_tipo_anexo(string $bytes, string $nome): ?string
{
    $img = tipo_pela_assinatura($bytes);
    if ($img) {
        return $img;
    }
    $ext = strtolower(pathinfo($nome, PATHINFO_EXTENSION));
    if (str_starts_with($bytes, '%PDF-') && $ext === 'pdf') {
        return 'application/pdf';
    }
    if (str_starts_with($bytes, "PK\x03\x04")) {
        return ['docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'][$ext] ?? null;
    }
    if (str_starts_with($bytes, "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1")) {
        return ['doc' => 'application/msword', 'xls' => 'application/vnd.ms-excel'][$ext] ?? null;
    }
    return null;
}

function chat_nome_seguro(string $nome): string
{
    $n = preg_replace('/[\x00-\x1f\x7f\\\\\/:*?"<>|]/u', '_', basename(str_replace('\\', '/', $nome)));
    $n = trim((string) $n);
    return mb_substr($n === '' ? 'arquivo' : $n, 0, 200);
}

function chat_guardar_arquivo(array $a): array
{
    if ($a['erro'] === UPLOAD_ERR_INI_SIZE || $a['erro'] === UPLOAD_ERR_FORM_SIZE || $a['tamanho'] > CHAT_MAX_BYTES) {
        return ['erro' => 'O arquivo "' . chat_nome_seguro($a['nome']) . '" passa de ' . (CHAT_MAX_BYTES / 1024 / 1024) . ' MB.'];
    }
    if ($a['erro'] !== UPLOAD_ERR_OK || !is_uploaded_file($a['tmp']) || $a['tamanho'] === 0) {
        return ['erro' => 'Não foi possível receber "' . chat_nome_seguro($a['nome']) . '". Tente de novo.'];
    }
    $bytes = (string) file_get_contents($a['tmp']);
    $mime = chat_tipo_anexo($bytes, $a['nome']);
    if (!$mime) {
        return ['erro' => 'Tipo de arquivo não permitido em "' . chat_nome_seguro($a['nome']) . '". Use imagem, PDF, Word ou Excel.'];
    }
    $largura = $altura = null;
    if (str_starts_with($mime, 'image/')) {
        $t = @getimagesizefromstring($bytes);
        if ($t) {
            [$largura, $altura] = [$t[0], $t[1]];
        }
    }
    $chave = 'chat/' . uuid7();
    $destino = raiz_arquivos() . '/' . $chave;
    $pasta = dirname($destino);
    if (!is_dir($pasta) && !mkdir($pasta, 0750, true) && !is_dir($pasta)) {
        error_log('[intranet] não consegui criar ' . $pasta);
        return ['erro' => 'Não foi possível guardar o arquivo.'];
    }
    if (file_put_contents($destino, $bytes, LOCK_EX) === false) {
        return ['erro' => 'Não foi possível guardar o arquivo.'];
    }
    return ['chave' => $chave, 'nome' => chat_nome_seguro($a['nome']), 'mime' => $mime, 'tamanho' => strlen($bytes), 'largura' => $largura, 'altura' => $altura];
}

/** Entrega um anexo, só a quem participa da conversa. */
function chat_servir_anexo(): void
{
    $s = sessao_valida();
    if (!$s || $s['user']['must_change_password'] || !pode($s['user']['role'], 'chat:use')) {
        http_response_code(401);
        exit;
    }
    $id = param('id') ?? '';
    $a = eh_uuid($id) ? uma(
        'SELECT a.*, m.conversation_id FROM message_attachments a JOIN messages m ON m.id = a.message_id WHERE a.id = ?',
        [$id],
    ) : null;
    if (!$a || !uma('SELECT 1 AS ok FROM conversation_members WHERE conversation_id = ? AND user_id = ?', [$a['conversation_id'], $s['user']['id']])) {
        http_response_code(404);
        exit;
    }
    $partes = explode('/', (string) $a['object_key']);
    $caminho = count($partes) === 2 && $partes[0] === 'chat' && eh_uuid($partes[1]) ? raiz_arquivos() . '/chat/' . $partes[1] : null;
    if (!$caminho || !is_file($caminho)) {
        http_response_code(404);
        exit;
    }
    $imagem = str_starts_with($a['mime'], 'image/');
    header('Content-Type: ' . $a['mime']);
    header('Content-Length: ' . filesize($caminho));
    header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: sandbox; default-src 'none'");
    header('Content-Disposition: ' . ($imagem ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($a['nome_original']));
    header('Cache-Control: private, max-age=31536000, immutable');
    readfile($caminho);
    exit;
}
