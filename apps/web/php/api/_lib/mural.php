<?php
/**
 * Mural de publicações (comunicados, contratações, agenda e eventos), no estilo de uma rede social:
 * publicar com fotos, curtir/amar, comentar. Só quem tem a permissão post:create publica; todo
 * mundo lê, reage e comenta. Publicações vencidas saem do mural e são apagadas.
 * Mesmas regras de packages/shared (schemas de posts) repetidas aqui, porque quem chama a API pode
 * não ser o nosso site.
 */
declare(strict_types=1);

const MURAL_PAGINA = 10;
const MURAL_MAX_TEXTO = 5000;
const MURAL_MAX_COMENTARIO = 2000;
const MURAL_MAX_IMAGENS = 6;
const MURAL_MAX_BYTES_IMAGEM = 5 * 1024 * 1024;
const MURAL_MAX_MENCOES = 12;

// ---------------------------------------------------------------------------------------------
// Datas do prazo (fuso da clínica, como addMonthsInTz/endOfDayInTz do front)
// ---------------------------------------------------------------------------------------------

function mural_max_meses(): int
{
    return min(6, max(1, (int) (config()['post_max_meses'] ?? 6)));
}

/** Fim do dia, no horário de Brasília, de hoje + N meses de calendário (cai no último dia do mês se preciso). */
function mural_prazo_maximo(): DateTimeImmutable
{
    $hoje = new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo'));
    $y = (int) $hoje->format('Y');
    $m = (int) $hoje->format('n') + mural_max_meses();
    $d = (int) $hoje->format('j');
    $y += intdiv($m - 1, 12);
    $m = (($m - 1) % 12) + 1;
    $ultimo = (int) (new DateTimeImmutable(sprintf('%04d-%02d-01', $y, $m)))->format('t');
    return fim_do_dia_brasilia(sprintf('%04d-%02d-%02d', $y, $m, min($d, $ultimo)));
}

// ---------------------------------------------------------------------------------------------
// Montagem dos DTOs
// ---------------------------------------------------------------------------------------------

const MURAL_SQL_POST = 'SELECT p.*, u.nome AS autor_nome, u.cargo AS autor_cargo, u.avatar_key AS autor_avatar,
        u.updated_at AS autor_atualizado, su.nome AS autor_setor, su.sigla AS autor_setor_sigla,
        ss.nome AS setor_nome, ss.nome_publico AS setor_publico, ss.sigla AS setor_sigla
   FROM posts p
   JOIN users u ON u.id = p.author_id
   LEFT JOIN setores su ON su.id = u.setor_id
   LEFT JOIN setores ss ON ss.id = p.setor_autor_id';

function mural_url_midia(string $id): string
{
    return rtrim((string) config()['base'], '/') . '/api/?r=post-midia&id=' . $id;
}

/** @param array[] $linhas linhas de MURAL_SQL_POST */
function mural_dto_posts(array $linhas, string $euId): array
{
    if (!$linhas) {
        return [];
    }
    $ids = pg_uuids(array_column($linhas, 'id'));
    $midia = $reacoes = $minhas = $comentarios = $mencoes = [];
    foreach (consultar('SELECT * FROM post_media WHERE post_id = ANY(?::uuid[]) ORDER BY ordem, id', [$ids]) as $m) {
        $midia[$m['post_id']][] = [
            'id' => $m['id'],
            'url' => mural_url_midia($m['id']),
            'width' => (int) $m['width'],
            'height' => (int) $m['height'],
            'alt' => '',
        ];
    }
    foreach (consultar('SELECT post_id, tipo, count(*) AS n FROM post_reactions WHERE post_id = ANY(?::uuid[]) GROUP BY post_id, tipo', [$ids]) as $r) {
        $reacoes[$r['post_id']][$r['tipo']] = (int) $r['n'];
    }
    foreach (consultar('SELECT post_id, tipo FROM post_reactions WHERE post_id = ANY(?::uuid[]) AND user_id = ?', [$ids, $euId]) as $r) {
        $minhas[$r['post_id']] = $r['tipo'];
    }
    foreach (consultar('SELECT post_id, count(*) AS n FROM post_comments WHERE post_id = ANY(?::uuid[]) AND hidden_at IS NULL GROUP BY post_id', [$ids]) as $r) {
        $comentarios[$r['post_id']] = (int) $r['n'];
    }
    foreach (consultar(
        'SELECT pm.post_id, u.id, u.nome, u.cargo, u.avatar_key, u.updated_at, s.nome AS setor
           FROM post_mentions pm JOIN users u ON u.id = pm.user_id LEFT JOIN setores s ON s.id = u.setor_id
          WHERE pm.post_id = ANY(?::uuid[]) ORDER BY pm.ordem',
        [$ids],
    ) as $m) {
        $mencoes[$m['post_id']][] = [
            'id' => $m['id'], 'nome' => $m['nome'], 'setor' => $m['setor'], 'cargo' => $m['cargo'],
            'avatarUrl' => $m['avatar_key'] ? url_arquivo('avatar', $m['id'], $m['updated_at']) : null,
        ];
    }

    return array_map(function ($p) use ($midia, $reacoes, $minhas, $comentarios, $mencoes) {
        $id = $p['id'];
        if ($p['setor_autor_id']) {
            $nome = $p['setor_publico'] ?: $p['setor_nome'];
            $autor = [
                'tipo' => 'SETOR',
                'id' => $p['setor_autor_id'],
                'nome' => $nome,
                'subtitulo' => $p['setor_nome'],
                'subtituloCurto' => $p['setor_sigla'] ?: $p['setor_nome'],
                'sigla' => $p['setor_sigla'] ?: chat_sigla((string) $nome),
                'avatarUrl' => null,
            ];
        } else {
            $autor = [
                'tipo' => 'PESSOA',
                'id' => $p['author_id'],
                'nome' => $p['autor_nome'],
                'subtitulo' => $p['autor_setor'] ?? $p['autor_cargo'],
                'subtituloCurto' => $p['autor_setor_sigla'] ?? $p['autor_setor'] ?? $p['autor_cargo'],
                'sigla' => chat_sigla((string) $p['autor_nome']),
                'avatarUrl' => $p['autor_avatar'] ? url_arquivo('avatar', $p['author_id'], $p['autor_atualizado']) : null,
            ];
        }
        return [
            'id' => $id,
            'categoria' => $p['categoria'],
            'conteudo' => $p['conteudo'],
            'publishedAt' => iso($p['published_at']),
            'expiresAt' => iso($p['expires_at']),
            'autor' => $autor,
            'media' => $midia[$id] ?? [],
            'mencoes' => $mencoes[$id] ?? [],
            'reacoes' => ['CURTIR' => $reacoes[$id]['CURTIR'] ?? 0, 'AMEI' => $reacoes[$id]['AMEI'] ?? 0],
            'minhaReacao' => $minhas[$id] ?? null,
            'totalComentarios' => $comentarios[$id] ?? 0,
            'souAutor' => $p['author_id'] === $euId,
        ];
    }, $linhas);
}

function mural_dto_comentarios(array $linhas): array
{
    return array_map(fn ($c) => [
        'id' => $c['id'],
        'autor' => [
            'id' => $c['author_id'], 'nome' => $c['autor_nome'], 'setor' => $c['setor'], 'cargo' => $c['cargo'],
            'avatarUrl' => $c['avatar_key'] ? url_arquivo('avatar', $c['author_id'], $c['autor_atualizado']) : null,
        ],
        'conteudo' => $c['conteudo'],
        'oculto' => $c['hidden_at'] !== null,
        'createdAt' => iso($c['created_at']),
        'updatedAt' => iso($c['updated_at']),
    ], $linhas);
}

const MURAL_SQL_COMENTARIO = 'SELECT c.*, u.nome AS autor_nome, u.cargo, u.avatar_key, u.updated_at AS autor_atualizado, s.nome AS setor
   FROM post_comments c JOIN users u ON u.id = c.author_id LEFT JOIN setores s ON s.id = u.setor_id';

// ---------------------------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------------------------

/** Apaga o que venceu (fotos incluídas). Barato: roda de vez em quando. */
function mural_limpar_vencidas(): void
{
    foreach (consultar('SELECT m.object_key FROM post_media m JOIN posts p ON p.id = m.post_id WHERE p.expires_at < now() LIMIT 500') as $m) {
        remover_arquivo($m['object_key']);
    }
    executar('DELETE FROM posts WHERE id IN (SELECT id FROM posts WHERE expires_at < now() LIMIT 200)');
}

function mural_rota_feed(): void
{
    $eu = exigir();
    if (random_int(1, 40) === 1) {
        mural_limpar_vencidas();
    }
    $onde = ['p.expires_at > now()', 'p.published_at <= now()'];
    $p = [];
    $cat = param('categoria');
    if ($cat !== null && $cat !== '') {
        if (!in_array($cat, compartilhado()['postCategorias'], true)) {
            json(['posts' => [], 'proximo' => null]);
        }
        // Categoria nova que o banco ainda não conhece (atualização do banco pendente): lista vazia,
        // em vez de erro na página.
        $existe = uma(
            "SELECT 1 AS ok FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
              WHERE t.typname = 'post_categoria' AND e.enumlabel = ?",
            [$cat],
        );
        if (!$existe) {
            json(['posts' => [], 'proximo' => null]);
        }
        $onde[] = 'p.categoria = ?::post_categoria';
        $p[] = $cat;
    }
    $antes = param('antes');
    if ($antes !== null && $antes !== '') {
        [$quando, $id] = array_pad(explode('|', $antes, 2), 2, '');
        if (!eh_uuid($id) || !preg_match('/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/', $quando)) {
            json(['erro' => 'Cursor inválido.']);
        }
        $onde[] = '(p.published_at, p.id) < (?::timestamptz, ?::uuid)';
        array_push($p, $quando, $id);
    }
    $linhas = consultar(
        MURAL_SQL_POST . ' WHERE ' . implode(' AND ', $onde) . ' ORDER BY p.published_at DESC, p.id DESC LIMIT ' . (MURAL_PAGINA + 1),
        $p,
    );
    $temMais = count($linhas) > MURAL_PAGINA;
    $linhas = array_slice($linhas, 0, MURAL_PAGINA);
    $ultimo = $linhas ? $linhas[count($linhas) - 1] : null;
    json([
        'posts' => mural_dto_posts($linhas, $eu['id']),
        'proximo' => $temMais && $ultimo ? iso($ultimo['published_at']) . '|' . $ultimo['id'] : null,
    ]);
}

function mural_rota_post(): void
{
    $eu = exigir();
    $id = param('id');
    $linha = eh_uuid($id) ? uma(MURAL_SQL_POST . ' WHERE p.id = ? AND p.expires_at > now() AND p.published_at <= now()', [$id]) : null;
    if (!$linha) {
        json(['erro' => 'Publicação não encontrada.'], 404);
    }
    json(mural_dto_posts([$linha], $eu['id'])[0]);
}

function mural_rota_comentarios(): void
{
    exigir();
    $id = param('id');
    if (!eh_uuid($id)) {
        json(['erro' => 'Publicação não encontrada.'], 404);
    }
    json(mural_dto_comentarios(consultar(
        MURAL_SQL_COMENTARIO . ' WHERE c.post_id = ? AND c.hidden_at IS NULL ORDER BY c.created_at, c.id LIMIT 300',
        [$id],
    )));
}

/** Entrega uma foto de publicação, para quem está logado. */
function mural_servir_midia(): void
{
    $s = sessao_valida();
    if (!$s || $s['user']['must_change_password']) {
        http_response_code(401);
        exit;
    }
    $id = param('id') ?? '';
    $m = eh_uuid($id) ? uma(
        'SELECT m.object_key FROM post_media m JOIN posts p ON p.id = m.post_id WHERE m.id = ? AND p.expires_at > now()',
        [$id],
    ) : null;
    $caminho = $m ? caminho_da_chave((string) $m['object_key']) : null;
    $bytes = $caminho && is_file($caminho) ? (string) file_get_contents($caminho) : '';
    $mime = tipo_pela_assinatura($bytes);
    if (!$mime) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . strlen($bytes));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, max-age=31536000, immutable');
    echo $bytes;
    exit;
}

// ---------------------------------------------------------------------------------------------
// Publicar, editar, excluir
// ---------------------------------------------------------------------------------------------

function mural_imagens_enviadas(): array
{
    $f = $_FILES['imagens'] ?? null;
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
        $lista[] = ['tmp' => (string) $get('tmp_name'), 'erro' => (int) $get('error'), 'tamanho' => (int) $get('size')];
    }
    return $lista;
}

function mural_acao_publicar(): void
{
    $eu = exigir('post:create');
    $campos = [];

    $categoria = campo('categoria') ?? '';
    if (!in_array($categoria, compartilhado()['postCategorias'], true)) {
        $campos['categoria'] = 'Escolha uma categoria';
    }
    // O texto vem formatado (negrito, cor, listas...): é reconstruído aqui, só com o que é permitido.
    $bruto = trim((string) campo('conteudo'));
    $texto = mb_strlen($bruto) > RICO_HTML_MAX ? '' : rico_limpar($bruto);
    if (mb_strlen($bruto) > RICO_HTML_MAX) {
        $campos['conteudo'] = 'O texto está grande demais';
    } elseif ($texto === '') {
        $campos['conteudo'] = 'Escreva o conteúdo da publicação';
    } elseif (mb_strlen(rico_texto($texto)) > MURAL_MAX_TEXTO) {
        $campos['conteudo'] = 'Use no máximo ' . MURAL_MAX_TEXTO . ' caracteres';
    }
    $expira = fim_do_dia_brasilia((string) campo('expiraEm'));
    $maximo = mural_prazo_maximo();
    $meses = mural_max_meses();
    if (!$expira) {
        $campos['expiresAt'] = 'Escolha até quando a publicação fica visível';
    } elseif ($expira <= new DateTimeImmutable('now', new DateTimeZone('UTC'))) {
        $campos['expiresAt'] = 'A data de expiração precisa ser no futuro';
    } elseif ($expira > $maximo) {
        $campos['expiresAt'] = 'A publicação pode ficar visível por no máximo ' . ($meses === 1 ? '1 mês' : "$meses meses");
    }
    $mencoes = array_values(array_unique(array_filter(campos('mencoes'), 'eh_uuid')));
    if (count($mencoes) > MURAL_MAX_MENCOES) {
        $campos['mencoes'] = 'Cite no máximo ' . MURAL_MAX_MENCOES . ' pessoas';
    }

    // Imagens: o tipo vem do CONTEÚDO do arquivo (o navegador já reduziu, mas aqui não se confia nisso).
    $imagens = mural_imagens_enviadas();
    $bytes = [];
    if (count($imagens) > MURAL_MAX_IMAGENS) {
        $campos['imagens'] = 'Envie no máximo ' . MURAL_MAX_IMAGENS . ' imagens.';
    } else {
        foreach ($imagens as $im) {
            $conteudo = ($im['erro'] === UPLOAD_ERR_OK && is_uploaded_file($im['tmp'])) ? (string) file_get_contents($im['tmp']) : '';
            if ($im['erro'] !== UPLOAD_ERR_OK || $im['tamanho'] > MURAL_MAX_BYTES_IMAGEM || !tipo_pela_assinatura($conteudo)) {
                $campos['imagens'] = 'Use imagens PNG, JPG ou WEBP de até 5 MB.';
                break;
            }
            $bytes[] = $conteudo;
        }
    }
    if ($campos) {
        json(['campos' => $campos]);
    }

    $setorAutor = marcado('comoSetor') ? $eu['setor_id'] : null;
    $id = uuid7();
    $chaves = [];
    db()->beginTransaction();
    try {
        executar(
            'INSERT INTO posts (id, author_id, setor_autor_id, categoria, conteudo, expires_at, updated_at)
             VALUES (?, ?, ?, ?::post_categoria, ?, ?::timestamptz, now())',
            [$id, $eu['id'], $setorAutor, $categoria, $texto, pg_data($expira)],
        );
        foreach ($bytes as $i => $b) {
            $chave = 'post/' . uuid7();
            $destino = caminho_da_chave($chave);
            $pasta = dirname((string) $destino);
            if (!is_dir($pasta) && !mkdir($pasta, 0750, true) && !is_dir($pasta)) {
                throw new RuntimeException('não consegui criar ' . $pasta);
            }
            file_put_contents((string) $destino, $b, LOCK_EX);
            $chaves[] = $chave;
            $t = @getimagesizefromstring($b) ?: [0, 0];
            executar(
                'INSERT INTO post_media (id, post_id, object_key, mime, width, height, ordem) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [uuid7(), $id, $chave, tipo_pela_assinatura($b), max(1, (int) $t[0]), max(1, (int) $t[1]), $i],
            );
        }
        foreach ($mencoes as $ordem => $u) {
            if (uma("SELECT 1 AS ok FROM users WHERE id = ? AND status = 'active'", [$u])) {
                executar('INSERT INTO post_mentions (post_id, user_id, ordem) VALUES (?, ?, ?)', [$id, $u, $ordem]);
            }
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        foreach ($chaves as $c) {
            remover_arquivo($c);
        }
        throw $e;
    }
    auditar($eu['id'], 'CRIAR', 'Publicação', $id, null, ['titulo' => mb_substr($texto, 0, 80), 'categoria' => $categoria]);
    json(['ok' => 'Publicação feita.', 'id' => $id]);
}

/** A publicação, se quem pediu é o autor ou tem a permissão "qualquer". */
function mural_post_da_pessoa(array $eu, string $permissaoQualquer): array
{
    $id = campo('id') ?? param('id');
    $p = eh_uuid($id) ? uma('SELECT * FROM posts WHERE id = ?', [$id]) : null;
    if (!$p) {
        json(['erro' => 'Publicação não encontrada.'], 404);
    }
    if ($p['author_id'] !== $eu['id'] && !pode($eu['role'], $permissaoQualquer)) {
        negado();
    }
    return $p;
}

function mural_acao_editar(): void
{
    $eu = exigir('post:create');
    $p = mural_post_da_pessoa($eu, 'post:update:any');
    $bruto = trim((string) campo('conteudo'));
    $texto = mb_strlen($bruto) > RICO_HTML_MAX ? '' : rico_limpar($bruto);
    if ($texto === '' || mb_strlen(rico_texto($texto)) > MURAL_MAX_TEXTO) {
        json(['erro' => 'Escreva o conteúdo (até ' . MURAL_MAX_TEXTO . ' caracteres).']);
    }
    executar('UPDATE posts SET conteudo = ?, updated_at = now() WHERE id = ?', [$texto, $p['id']]);
    auditar($eu['id'], 'EDITAR', 'Publicação', $p['id'], ['titulo' => mb_substr(rico_texto((string) $p['conteudo']), 0, 80)], ['titulo' => mb_substr(rico_texto($texto), 0, 80)]);
    json(['mensagem' => 'Publicação atualizada.', 'ok' => 'Publicação atualizada.']);
}

function mural_acao_excluir(): void
{
    $eu = exigir('post:create');
    $p = mural_post_da_pessoa($eu, 'post:delete:any');
    foreach (consultar('SELECT object_key FROM post_media WHERE post_id = ?', [$p['id']]) as $m) {
        remover_arquivo($m['object_key']);
    }
    executar('DELETE FROM posts WHERE id = ?', [$p['id']]);
    auditar($eu['id'], 'EXCLUIR', 'Publicação', $p['id'], ['titulo' => mb_substr(rico_texto((string) $p['conteudo']), 0, 80)]);
    json(['ok' => 'Publicação excluída.']);
}

// ---------------------------------------------------------------------------------------------
// Reagir e comentar
// ---------------------------------------------------------------------------------------------

function mural_post_visivel(): array
{
    $id = campo('id');
    $p = eh_uuid($id) ? uma('SELECT id FROM posts WHERE id = ? AND expires_at > now()', [$id]) : null;
    if (!$p) {
        json(['erro' => 'Publicação não encontrada.'], 404);
    }
    return $p;
}

/** tipo = CURTIR | AMEI; vazio remove a reação. Trocar de tipo substitui. */
function mural_acao_reagir(): void
{
    $eu = exigir('post:react');
    $p = mural_post_visivel();
    $tipo = campo('tipo');
    if ($tipo === null || $tipo === '') {
        executar('DELETE FROM post_reactions WHERE post_id = ? AND user_id = ?', [$p['id'], $eu['id']]);
    } elseif (in_array($tipo, ['CURTIR', 'AMEI'], true)) {
        executar(
            'INSERT INTO post_reactions (post_id, user_id, tipo) VALUES (?, ?, ?::reaction_tipo)
             ON CONFLICT (post_id, user_id) DO UPDATE SET tipo = EXCLUDED.tipo, created_at = now()',
            [$p['id'], $eu['id'], $tipo],
        );
    } else {
        json(['erro' => 'Reação inválida.']);
    }
    $r = ['CURTIR' => 0, 'AMEI' => 0];
    foreach (consultar('SELECT tipo, count(*) AS n FROM post_reactions WHERE post_id = ? GROUP BY tipo', [$p['id']]) as $x) {
        $r[$x['tipo']] = (int) $x['n'];
    }
    json(['reacoes' => $r, 'minhaReacao' => ($tipo === '' || $tipo === null) ? null : $tipo]);
}

function mural_acao_comentar(): void
{
    $eu = exigir('comment:create');
    $p = mural_post_visivel();
    $texto = trim((string) campo('conteudo'));
    if ($texto === '') {
        json(['erro' => 'Escreva um comentário']);
    }
    if (mb_strlen($texto) > MURAL_MAX_COMENTARIO) {
        json(['erro' => 'O comentário passa de ' . MURAL_MAX_COMENTARIO . ' caracteres.']);
    }
    if ((int) uma("SELECT count(*) AS n FROM post_comments WHERE author_id = ? AND created_at > now() - interval '1 minute'", [$eu['id']])['n'] >= 20) {
        json(['erro' => 'Você está comentando rápido demais. Espere um instante.']);
    }
    $id = uuid7();
    executar('INSERT INTO post_comments (id, post_id, author_id, conteudo, updated_at) VALUES (?, ?, ?, ?, now())', [$id, $p['id'], $eu['id'], $texto]);
    json(['comentario' => mural_dto_comentarios([uma(MURAL_SQL_COMENTARIO . ' WHERE c.id = ?', [$id])])[0]]);
}

/** Quem escreveu apaga o próprio; quem modera (supervisor/admin) oculta o de qualquer pessoa. */
function mural_acao_apagar_comentario(): void
{
    $eu = exigir();
    $id = campo('id');
    $c = eh_uuid($id) ? uma('SELECT * FROM post_comments WHERE id = ?', [$id]) : null;
    if (!$c) {
        json(['erro' => 'Comentário não encontrado.'], 404);
    }
    if ($c['author_id'] === $eu['id'] && pode($eu['role'], 'comment:delete:own')) {
        executar('DELETE FROM post_comments WHERE id = ?', [$id]);
    } elseif (pode($eu['role'], 'comment:moderate')) {
        executar('UPDATE post_comments SET hidden_by = ?, hidden_at = now() WHERE id = ?', [$eu['id'], $id]);
        auditar($eu['id'], 'EXCLUIR', 'Comentário', $id, ['conteudo' => mb_substr((string) $c['conteudo'], 0, 80)]);
    } else {
        negado();
    }
    json(['ok' => true]);
}

/** Busca nas publicações (texto e nome do autor), sem diferenciar acento nem maiúscula. */
function mural_rota_busca(): void
{
    $eu = exigir();
    $q = normalizar((string) param('q'));
    if (mb_strlen($q) < 2) {
        json([]);
    }
    $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $q) . '%';
    $sem = fn (string $col) => "translate(lower($col), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')";
    $linhas = consultar(
        MURAL_SQL_POST . ' WHERE p.expires_at > now() AND p.published_at <= now()
            AND (' . $sem("regexp_replace(p.conteudo, '<[^>]*>', ' ', 'g')") . ' LIKE ? OR ' . $sem('u.nome') . ' LIKE ?)
          ORDER BY p.published_at DESC, p.id DESC LIMIT 20',
        [$like, $like],
    );
    json(mural_dto_posts($linhas, $eu['id']));
}
