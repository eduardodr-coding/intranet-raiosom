<?php
/**
 * Sessões, senhas, bloqueio por tentativas, permissões e auditoria. Mesma lógica de
 * apps/web/src/lib/auth (modo Node), sobre as mesmas tabelas: as duas versões podem até conviver.
 */
declare(strict_types=1);

const SESSAO_COOKIE = 'rs_sessao';
const LIMITE_FALHAS_USUARIO = 5;
const LIMITE_FALHAS_IP = 100;
const JANELA_BLOQUEIO_MIN = 15;

// ---------------------------------------------------------------------------------------------
// Senhas: argon2id com os parâmetros da OWASP, o mesmo formato do pacote argon2 do Node.
// ---------------------------------------------------------------------------------------------

function hash_senha(string $senha): string
{
    if (defined('PASSWORD_ARGON2ID')) {
        return password_hash($senha, PASSWORD_ARGON2ID, [
            'memory_cost' => 19456,
            'time_cost' => 2,
            'threads' => 1,
        ]);
    }
    if (function_exists('sodium_crypto_pwhash_str')) {
        return sodium_crypto_pwhash_str($senha, 2, 19456 * 1024);
    }
    // PHP sem argon2 (hospedagens antigas): bcrypt, também seguro. Aqui só vale para contas criadas
    // por este PHP; hashes argon2id de outro modo precisam de argon2 ou sodium para serem conferidos.
    return password_hash($senha, PASSWORD_BCRYPT, ['cost' => 12]);
}

/**
 * O pacote argon2 do Node grava os parâmetros como "m=..,p=..,t=.."; a libargon2 do PHP só lê na
 * ordem "m=..,t=..,p=..". O conteúdo é o mesmo: só reordena, para as senhas criadas no modo Node
 * (seed, importação pelo terminal) continuarem valendo.
 */
function hash_argon2_normalizado(string $hash): string
{
    if (!preg_match('/^(\$argon2(?:id|i|d)\$v=\d+\$)([^$]+)(\$.+)$/', $hash, $m)) {
        return $hash;
    }
    $p = [];
    foreach (explode(',', $m[2]) as $par) {
        [$k, $v] = array_pad(explode('=', $par, 2), 2, '');
        $p[$k] = $v;
    }
    if (!isset($p['m'], $p['t'], $p['p'])) {
        return $hash;
    }
    return $m[1] . 'm=' . $p['m'] . ',t=' . $p['t'] . ',p=' . $p['p'] . $m[3];
}

function verificar_senha(string $hash, string $senha): bool
{
    $hash = hash_argon2_normalizado($hash);
    if (str_starts_with($hash, '$argon2') && !defined('PASSWORD_ARGON2ID') && function_exists('sodium_crypto_pwhash_str_verify')) {
        return sodium_crypto_pwhash_str_verify($hash, $senha);
    }
    return password_verify($senha, $hash);
}

/** O PHP desta hospedagem consegue conferir hashes argon2id (os criados pelo modo Node)? */
function suporta_argon2(): bool
{
    return defined('PASSWORD_ARGON2ID') || function_exists('sodium_crypto_pwhash_str_verify');
}

/**
 * Quando o usuário não existe a senha é conferida contra este hash: o tempo não revela nada.
 * Tem de ser do mesmo tipo dos hashes de verdade, para custar o mesmo.
 */
function hash_falso(): string
{
    if (suporta_argon2() && (defined('PASSWORD_ARGON2ID') || function_exists('sodium_crypto_pwhash_str'))) {
        return '$argon2id$v=19$m=19456,t=2,p=1$L3VBRWVqNEdkN2VhWHNjTg$K/w0ASP1Zt13kfpB5VX3ARPHEjkfCXaYGbGGKs6Wv0k';
    }
    return '$2y$12$h0qxvnUDTu32Eybo3hNMLu.GAoLD2KlBYTaFSP./KZakyg.WYQBfO';
}

/**
 * Senha provisória: 6 números aleatórios, fáceis de ditar. Vale só até o primeiro acesso (a troca é
 * obrigatória); o bloqueio por tentativas protege essa janela. Sem 111111, 123456, 654321...
 */
function gerar_senha_temporaria(): string
{
    do {
        $senha = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $fraca = preg_match('/^(\d)\1{5}$/', $senha) === 1
            || str_contains('0123456789', $senha)
            || str_contains('9876543210', $senha);
    } while ($fraca);
    return $senha;
}

// ---------------------------------------------------------------------------------------------
// Bloqueio por tentativas
// ---------------------------------------------------------------------------------------------

function login_bloqueado(string $username, ?string $ip): bool
{
    $desde = "now() - interval '" . JANELA_BLOQUEIO_MIN . " minutes'";
    $porUsuario = (int) uma(
        "SELECT count(*) AS n FROM tentativas_login WHERE username = ? AND sucesso = false AND criada_em >= $desde",
        [$username],
    )['n'];
    if ($porUsuario >= LIMITE_FALHAS_USUARIO) {
        return true;
    }
    if ($ip === null) {
        return false;
    }
    $porIp = (int) uma(
        "SELECT count(*) AS n FROM tentativas_login WHERE ip = ? AND sucesso = false AND criada_em >= $desde",
        [$ip],
    )['n'];
    return $porIp >= LIMITE_FALHAS_IP;
}

function registrar_tentativa(string $username, ?string $ip, bool $sucesso): void
{
    executar(
        'INSERT INTO tentativas_login (username, ip, sucesso) VALUES (?, ?, ?)',
        [mb_substr($username, 0, 64), $ip, $sucesso ? 'true' : 'false'],
    );
    if ($sucesso) {
        executar('DELETE FROM tentativas_login WHERE username = ? AND sucesso = false', [$username]);
    }
    if (random_int(1, 50) === 1) {
        executar("DELETE FROM tentativas_login WHERE criada_em < now() - interval '1 day'");
        executar("DELETE FROM sessoes WHERE expira_em < now() - interval '1 day'");
    }
}

// ---------------------------------------------------------------------------------------------
// Sessão
// ---------------------------------------------------------------------------------------------

function hash_token(string $token): string
{
    return hash('sha256', $token);
}

function gravar_cookie(string $valor, bool $apagar = false): void
{
    setcookie(SESSAO_COOKIE, $valor, [
        'expires' => $apagar ? time() - 3600 : 0,
        // O cookie só vale dentro de /intranet: o resto do raiosom.com.br nunca o recebe.
        'path' => config()['base'] ?: '/',
        'secure' => (bool) config()['https'] && https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function abrir_sessao(string $userId): void
{
    $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    executar(
        "INSERT INTO sessoes (id, user_id, token_hash, expira_em, ip, user_agent)
         VALUES (?, ?, ?, now() + (? || ' hours')::interval, ?, ?)",
        [uuid7(), $userId, hash_token($token), (string) config()['sessao_max_horas'], ip_cliente(), agente_cliente()],
    );
    gravar_cookie($token);
}

function fechar_sessao_atual(): void
{
    $token = $_COOKIE[SESSAO_COOKIE] ?? null;
    if (is_string($token) && $token !== '') {
        executar(
            'UPDATE sessoes SET revogada_em = now() WHERE token_hash = ? AND revogada_em IS NULL',
            [hash_token($token)],
        );
    }
    gravar_cookie('', true);
}

function revogar_sessoes(string $userId, ?string $exceto = null): void
{
    if ($exceto) {
        executar(
            'UPDATE sessoes SET revogada_em = now() WHERE user_id = ? AND revogada_em IS NULL AND id <> ?',
            [$userId, $exceto],
        );
    } else {
        executar('UPDATE sessoes SET revogada_em = now() WHERE user_id = ? AND revogada_em IS NULL', [$userId]);
    }
}

/**
 * Lê o cookie e confere TUDO no banco: não revogada, dentro do teto, não ociosa e usuário ativo.
 * Devolve ['sessaoId' => ..., 'user' => linha de users + setor] ou null.
 */
function sessao_valida(): ?array
{
    static $cache = false;
    if ($cache !== false) {
        return $cache;
    }
    $cache = null;
    $token = $_COOKIE[SESSAO_COOKIE] ?? null;
    if (!is_string($token) || $token === '' || strlen($token) > 200) {
        return null;
    }
    $ociosa = (int) config()['sessao_ociosa_min'];
    $s = uma(
        "SELECT id, user_id, (now() - ultimo_uso_em) > interval '1 minute' AS renovar
           FROM sessoes
          WHERE token_hash = ? AND revogada_em IS NULL AND expira_em > now()
            AND ultimo_uso_em > now() - (? || ' minutes')::interval",
        [hash_token($token), (string) $ociosa],
    );
    if (!$s) {
        return null;
    }
    $u = uma(
        'SELECT u.*, s.nome AS setor_nome, s.sigla AS setor_sigla, s.unidade AS setor_unidade
           FROM users u LEFT JOIN setores s ON s.id = u.setor_id
          WHERE u.id = ? AND u.status = \'active\' AND u.anonymized_at IS NULL',
        [$s['user_id']],
    );
    if (!$u) {
        return null;
    }
    // Renova o "último uso" no máximo uma vez por minuto.
    if ($s['renovar']) {
        executar('UPDATE sessoes SET ultimo_uso_em = now() WHERE id = ?', [$s['id']]);
    }
    return $cache = ['sessaoId' => $s['id'], 'user' => $u];
}

/** O usuário da sessão no formato SessionUser do front. */
function usuario_da_sessao(array $u): array
{
    return [
        'id' => $u['id'],
        'nome' => $u['nome'],
        'username' => $u['username'],
        'role' => $u['role'],
        'setor' => $u['setor_id'] ? [
            'id' => $u['setor_id'],
            'nome' => $u['setor_nome'],
            'sigla' => $u['setor_sigla'],
            'unidade' => $u['setor_unidade'],
        ] : null,
        'cargo' => $u['cargo'],
        'avatarUrl' => $u['avatar_key'] ? url_arquivo('avatar', $u['id'], $u['updated_at']) : null,
        'themePref' => strtoupper((string) $u['theme_pref']),
        'mustChangePassword' => (bool) $u['must_change_password'],
        'email' => $u['email'],
        'telefone' => $u['telefone_interno'],
    ];
}

// ---------------------------------------------------------------------------------------------
// Permissões (matriz gerada de packages/shared/src/permissions.ts)
// ---------------------------------------------------------------------------------------------

function pode(?string $role, string $acao): bool
{
    if (!$role) {
        return false;
    }
    return in_array($acao, compartilhado()['permissoes'][$role] ?? [], true);
}

/**
 * Exige sessão válida, senha temporária já trocada e (se pedida) a permissão. Toda rota de dados
 * e toda ação passa por aqui: esconder botão no front é só UX.
 */
function exigir(?string $acao = null): array
{
    $s = sessao_valida();
    if (!$s) {
        nao_autenticado();
    }
    $u = $s['user'];
    if ($u['must_change_password']) {
        json(['erro' => 'Troque a senha temporária antes de continuar.', 'motivo' => 'trocar-senha'], 409);
    }
    if ($acao !== null && !pode($u['role'], $acao)) {
        negado();
    }
    return $u;
}

// ---------------------------------------------------------------------------------------------
// Auditoria (a tabela é imutável no banco: só INSERT)
// ---------------------------------------------------------------------------------------------

function limpar_segredos(mixed $v): mixed
{
    if (!is_array($v)) {
        return $v;
    }
    $segredos = ['passwordHash', 'senha', 'senhaTemporaria', 'tokenHash', 'password'];
    $r = [];
    foreach ($v as $k => $x) {
        $r[$k] = in_array($k, $segredos, true) ? '[omitido]' : limpar_segredos($x);
    }
    return $r;
}

/** Registra na trilha. Nunca derruba a ação: se falhar, vai para o log do PHP. */
function auditar(?string $actorId, string $acao, string $entidade, ?string $entidadeId = null, ?array $antes = null, ?array $depois = null): void
{
    try {
        executar(
            'INSERT INTO audit_log (actor_id, acao, entidade, entidade_id, antes, depois, ip)
             VALUES (?, ?, ?, ?, ?::jsonb, ?::jsonb, ?::inet)',
            [
                $actorId,
                mb_substr($acao, 0, 60),
                mb_substr($entidade, 0, 60),
                $entidadeId === null ? null : mb_substr($entidadeId, 0, 64),
                $antes === null ? null : json_encode(limpar_segredos($antes), JSON_UNESCAPED_UNICODE),
                $depois === null ? null : json_encode(limpar_segredos($depois), JSON_UNESCAPED_UNICODE),
                ip_cliente(),
            ],
        );
    } catch (Throwable $e) {
        error_log('[intranet][auditoria] ' . $acao . ': ' . $e->getMessage());
    }
}
