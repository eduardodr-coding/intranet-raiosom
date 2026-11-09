<?php
/**
 * Rotas de leitura: devolvem as listas no mesmo formato (DTOs de @intranet/shared) que o
 * RealSource do modo Node (apps/web/src/lib/data/real-source.ts). Todas exigem sessão; as do
 * painel exigem também a permissão da seção.
 */
declare(strict_types=1);

const STATUS_USUARIO = ['active' => 'ACTIVE', 'disabled' => 'DISABLED'];

function dto_setor(array $s): array
{
    return ['id' => $s['id'], 'nome' => $s['nome'], 'sigla' => $s['sigla'], 'unidade' => $s['unidade']];
}

function ler_setores(): array
{
    $oficiais = c()['setoresOficiais'];
    $lista = array_values(array_filter(
        consultar('SELECT id, nome, sigla, unidade FROM setores'),
        fn ($s) => in_array($s['nome'], $oficiais, true),
    ));
    // Ordem alfabética em português (sem depender da ordenação do banco: maiúsculas e acentos).
    usort($lista, fn ($a, $b) => strcmp(normalizar($a['nome']), normalizar($b['nome'])));
    return array_map('dto_setor', $lista);
}

function ler_links(): array
{
    return array_map(fn ($l) => [
        'chave' => $l['chave'],
        'titulo' => $l['titulo'],
        'tituloCurto' => $l['titulo_curto'] ?? $l['titulo'],
        'resumo' => $l['resumo'],
        'descricao' => $l['descricao'],
        'url' => $l['url'],
        'icone' => $l['icone'],
        'ordem' => (int) $l['ordem'],
        'noMenu' => (bool) $l['no_menu'],
    ], consultar('SELECT * FROM external_links ORDER BY ordem'));
}

function dto_banner(array $b): array
{
    return [
        'id' => $b['id'],
        'titulo' => $b['titulo'],
        'subtitulo' => $b['subtitulo'],
        'rotulo' => $b['rotulo'],
        'ctaTexto' => $b['cta_texto'],
        'link' => $b['link'],
        'imagemUrl' => $b['imagem_key'] ? url_arquivo('banner', $b['id'], $b['updated_at']) : null,
        'imagemAlt' => $b['titulo'],
    ];
}

function ler_banners(bool $soVigentes): array
{
    $where = $soVigentes ? 'WHERE ativo AND expires_at > now()' : '';
    $lista = consultar("SELECT * FROM banners $where ORDER BY ordem, created_at DESC");
    if ($soVigentes) {
        return array_map('dto_banner', $lista);
    }
    return array_map(fn ($b) => dto_banner($b) + [
        'expiresAt' => iso($b['expires_at']),
        'ativo' => (bool) $b['ativo'],
        'ordem' => (int) $b['ordem'],
    ], $lista);
}

function ler_sobreaviso(bool $soVigentes, ?string $deUsuario = null): array
{
    $where = $soVigentes ? 'WHERE s.inicio <= now() AND s.fim > now()' : '';
    $args = [];
    if ($deUsuario !== null) {
        $where = 'WHERE s.user_id = ?';
        $args = [$deUsuario];
    }
    return array_map(fn ($s) => [
        'id' => $s['id'],
        'userId' => $s['user_id'],
        'nome' => $s['nome'],
        'rotulo' => $s['rotulo'],
        'telefone' => $s['telefone'],
        'inicio' => iso($s['inicio']),
        'fim' => iso($s['fim']),
        'avatarUrl' => $s['avatar_key'] ? url_arquivo('avatar', $s['user_id'], $s['user_updated_at']) : null,
    ], consultar(
        "SELECT s.*, u.nome, u.avatar_key, u.updated_at AS user_updated_at
           FROM sobreaviso s JOIN users u ON u.id = s.user_id $where
          ORDER BY s.inicio, s.ordem",
        $args,
    ));
}

function ler_celulares(): array
{
    return array_map(fn ($c) => [
        'id' => $c['id'],
        'descricao' => $c['descricao'],
        'numero' => $c['numero'],
        'unidade' => $c['unidade'],
        'destaque' => (bool) $c['destaque'],
        'donoId' => $c['dono_id'],
    ], consultar('SELECT * FROM celulares_internos ORDER BY ordem, descricao'));
}

function ler_ramais(): array
{
    return array_map(fn ($r) => [
        'id' => $r['id'],
        'setorId' => $r['setor_id'],
        'setor' => $r['setor_nome'],
        'descricao' => $r['descricao'],
        'rotulo' => $r['descricao'],
        'local' => $r['local'],
        'numero' => $r['numero'],
        'unidade' => $r['unidade'],
        'observacao' => $r['observacao'],
        'destaque' => (bool) $r['destaque'],
        'ordem' => (int) $r['ordem'],
    ], consultar(
        'SELECT r.*, s.nome AS setor_nome FROM ramais r LEFT JOIN setores s ON s.id = r.setor_id
          ORDER BY r.ordem, r.numero',
    ));
}

function ler_eventos(): array
{
    return array_map(fn ($e) => [
        'id' => $e['id'],
        'titulo' => $e['titulo'],
        'local' => $e['local'],
        'dataHora' => iso($e['data_hora']),
    ], consultar("SELECT * FROM eventos WHERE data_hora >= now() - interval '1 day' ORDER BY data_hora"));
}

function ler_convenios(): array
{
    return array_map(fn ($c) => [
        'id' => $c['id'],
        'nome' => $c['nome'],
        'logoUrl' => $c['logo_key'] ? url_arquivo('convenio', $c['id'], $c['updated_at']) : null,
        'status' => $c['status'],
        'linkAutorizacao' => $c['link_autorizacao'],
        'updatedAt' => iso($c['updated_at']),
    ], consultar('SELECT * FROM convenios ORDER BY nome'));
}

function ler_medicos(bool $todos): array
{
    $lista = consultar(
        'SELECT id, nome, conselho, crm, especialidade, unidades::text AS unidades,
                foto_key, ativo, updated_at
           FROM medicos ' . ($todos ? '' : 'WHERE ativo ') . 'ORDER BY nome',
    );
    return array_map(function ($m) use ($todos) {
        $dto = [
            'id' => $m['id'],
            'nome' => $m['nome'],
            'conselho' => $m['conselho'],
            'crm' => $m['crm'],
            'especialidade' => $m['especialidade'],
            'unidades' => pg_array($m['unidades']),
            'fotoUrl' => $m['foto_key'] ? url_arquivo('medico', $m['id'], $m['updated_at']) : null,
        ];
        return $todos ? $dto + ['ativo' => (bool) $m['ativo']] : $dto;
    }, $lista);
}

function ler_equipe(string $equipe, bool $todos): array
{
    $ordem = ($todos ? '' : 'AND m.ativo ');
    try {
        $lista = consultar(
            'SELECT m.id, m.equipe, COALESCE(u.nome, m.nome) AS nome, m.funcao, m.setor, m.foto_key, m.ativo, m.updated_at,
                    m.user_id, u.avatar_key AS u_avatar, u.updated_at AS u_updated
               FROM equipe_membros m LEFT JOIN users u ON u.id = m.user_id AND u.anonymized_at IS NULL
              WHERE m.equipe = ? ' . $ordem . 'ORDER BY COALESCE(u.nome, m.nome)',
            [$equipe],
        );
    } catch (PDOException $e) {
        // 42703 = coluna user_id ainda não existe (atualizar-banco.sql pendente): lista sem a associação.
        if ($e->getCode() !== '42703') {
            throw $e;
        }
        $lista = array_map(fn ($m) => $m + ['user_id' => null, 'u_avatar' => null, 'u_updated' => null], consultar(
            'SELECT m.id, m.equipe, m.nome, m.funcao, m.setor, m.foto_key, m.ativo, m.updated_at
               FROM equipe_membros m WHERE m.equipe = ? ' . $ordem . 'ORDER BY m.nome',
            [$equipe],
        ));
    }
    return array_map(function ($m) use ($todos) {
        $dto = [
            'id' => $m['id'],
            'equipe' => $m['equipe'],
            'nome' => $m['nome'],
            'funcao' => $m['funcao'],
            'setor' => $m['setor'],
            // Foto própria do cadastro; sem ela, a foto do perfil da conta associada.
            'fotoUrl' => $m['foto_key']
                ? url_arquivo('equipe', $m['id'], $m['updated_at'])
                : ($m['u_avatar'] ? url_arquivo('avatar', $m['user_id'], $m['u_updated']) : null),
        ];
        return $todos ? $dto + ['ativo' => (bool) $m['ativo'], 'userId' => $m['user_id']] : $dto;
    }, $lista);
}

function equipe_do_pedido(): string
{
    $e = strtoupper((string) (param('equipe') ?? ''));
    if (!in_array($e, ['CIPA', 'BRIGADA'], true)) {
        json(['erro' => 'Equipe inválida.'], 400);
    }
    return $e;
}

function ler_usuarios(): array
{
    return array_map(fn ($u) => [
        'id' => $u['id'],
        'nome' => $u['nome'],
        'setor' => $u['setor_nome'],
        'cargo' => $u['cargo'],
        'avatarUrl' => $u['avatar_key'] ? url_arquivo('avatar', $u['id'], $u['updated_at']) : null,
        'username' => $u['username'],
        'email' => $u['email'],
        'role' => $u['role'],
        'status' => STATUS_USUARIO[$u['status']] ?? 'DISABLED',
        'setorId' => $u['setor_id'],
        'lastLoginAt' => iso($u['last_login_at']),
        'createdAt' => iso($u['created_at']),
    ], consultar(
        'SELECT u.*, s.nome AS setor_nome FROM users u LEFT JOIN setores s ON s.id = u.setor_id
          WHERE u.anonymized_at IS NULL ORDER BY u.nome',
    ));
}

/** Pessoas ativas (nome, setor, cargo): para escolher quem fica de sobreaviso. */
function ler_pessoas(): array
{
    return array_map(fn ($u) => [
        'id' => $u['id'],
        'nome' => $u['nome'],
        'setor' => $u['setor_nome'],
        'cargo' => $u['cargo'],
        'avatarUrl' => $u['avatar_key'] ? url_arquivo('avatar', $u['id'], $u['updated_at']) : null,
    ], consultar(
        "SELECT u.id, u.nome, u.cargo, u.avatar_key, u.updated_at, s.nome AS setor_nome
           FROM users u LEFT JOIN setores s ON s.id = u.setor_id
          WHERE u.status = 'active' AND u.anonymized_at IS NULL ORDER BY u.nome",
    ));
}

function ler_auditoria(): array
{
    $onde = [];
    $p = [];
    $actor = param('actorId');
    if ($actor !== null && $actor !== '') {
        if (!eh_uuid($actor)) {
            return [];
        }
        $onde[] = 'a.actor_id = ?';
        $p[] = $actor;
    }
    $acao = param('acao');
    if ($acao !== null && $acao !== '') {
        if (!in_array($acao, compartilhado()['auditAcoes'], true)) {
            return [];
        }
        $onde[] = 'a.acao = ?';
        $p[] = $acao;
    }
    foreach (['de' => '>=', 'ate' => '<='] as $nome => $op) {
        $dia = param($nome);
        if ($dia !== null && $dia !== '') {
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dia)) {
                return [];
            }
            $onde[] = "a.created_at $op ?::timestamptz";
            $p[] = $nome === 'de' ? "$dia 00:00:00-03:00" : "$dia 23:59:59.999-03:00";
        }
    }
    $where = $onde ? 'WHERE ' . implode(' AND ', $onde) : '';
    $lista = consultar(
        "SELECT a.id, a.acao, a.entidade, a.entidade_id, a.antes::text AS antes, a.depois::text AS depois,
                host(a.ip) AS ip, a.created_at, u.id AS ator_id, u.nome AS ator_nome, u.username AS ator_username
           FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id
           $where ORDER BY a.id DESC LIMIT 500",
        $p,
    );
    return array_map(function ($l) {
        $dados = json_decode((string) ($l['depois'] ?? $l['antes'] ?? 'null'), true);
        $dados = is_array($dados) ? $dados : [];
        return [
            'id' => (string) $l['id'],
            'ator' => $l['ator_id'] ? ['id' => $l['ator_id'], 'nome' => $l['ator_nome'], 'username' => $l['ator_username']] : null,
            'acao' => $l['acao'],
            'entidade' => $l['entidade'],
            'alvo' => $dados['nome'] ?? $dados['titulo'] ?? $dados['descricao'] ?? $l['entidade_id'],
            'ip' => $l['ip'],
            'createdAt' => iso($l['created_at']),
        ];
    }, $lista);
}

/** Despacha as rotas GET. */
function rota_leitura(string $r): void
{
    switch ($r) {
        case 'sessao':
            $s = sessao_valida();
            if (!$s) {
                nao_autenticado();
            }
            json(['user' => usuario_da_sessao($s['user'])]);
        case 'ramal-ti':
            // Único dado sem sessão: o ramal da TI que a tela de login mostra em "esqueci a senha".
            $r = uma(
                "SELECT r.numero FROM ramais r JOIN setores s ON s.id = r.setor_id
                  WHERE s.nome = 'Tecnologia da Informação' ORDER BY r.ordem, r.numero LIMIT 1",
            );
            json(['numero' => $r['numero'] ?? null]);
        case 'links':
            exigir();
            json(ler_links());
        case 'banners':
            exigir();
            json(ler_banners(true));
        case 'banners-admin':
            exigir('banner:write');
            json(ler_banners(false));
        case 'sobreaviso-vigente':
            exigir();
            json(ler_sobreaviso(true));
        case 'sobreavisos':
            exigir('directory:write');
            json(ler_sobreaviso(false));
        case 'meus-sobreavisos':
            $eu = exigir('contato:own');
            json(ler_sobreaviso(false, $eu['id']));
        case 'celulares':
            exigir();
            json(ler_celulares());
        case 'ramais':
            exigir();
            json(ler_ramais());
        case 'eventos':
            exigir();
            json(ler_eventos());
        case 'convenios':
            exigir();
            json(ler_convenios());
        case 'medicos':
            exigir();
            json(ler_medicos(false));
        case 'medicos-admin':
            exigir('directory:write');
            json(ler_medicos(true));
        case 'equipe':
            exigir();
            json(ler_equipe(equipe_do_pedido(), false));
        case 'equipe-admin':
            exigir('equipe:write');
            json(ler_equipe(equipe_do_pedido(), true));
        case 'setores':
            exigir();
            json(ler_setores());
        case 'usuarios':
            exigir('user:read');
            json(ler_usuarios());
        case 'pessoas':
            exigir('directory:write');
            json(ler_pessoas());
        case 'auditoria':
            exigir('audit:read');
            json(ler_auditoria());
        case 'chat-sync':
            chat_rota_sync();
            exit;
        case 'chat-historico':
            chat_rota_historico();
            exit;
        case 'chat-pessoas':
            chat_rota_pessoas();
            exit;
        case 'arquivo':
            servir_arquivo();
        case 'chat-arquivo':
            chat_servir_anexo();
        case 'mural-feed':
            mural_rota_feed();
            exit;
        case 'chat-relatorio':
            chat_rota_relatorio();
            exit;
        case 'mural-busca':
            mural_rota_busca();
            exit;
        case 'mural-post':
            mural_rota_post();
            exit;
        case 'mural-comentarios':
            mural_rota_comentarios();
            exit;
        case 'post-midia':
            mural_servir_midia();
    }
    json(['erro' => 'Rota desconhecida.'], 404);
}
