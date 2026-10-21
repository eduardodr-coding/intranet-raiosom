<?php
/**
 * Núcleo da API da intranet em PHP (hospedagem sem Node). Configuração, banco, respostas JSON e
 * utilitários. Nada aqui é acessível direto pelo navegador: a pasta _lib tem .htaccess que nega
 * tudo, e só api/index.php a inclui.
 *
 * Mesmas regras do modo Node (apps/web/src/lib): sessão por token aleatório guardado só como
 * hash, bloqueio por tentativas, permissões por perfil conferidas em TODA ação, trilha de
 * auditoria e arquivos fora da pasta pública.
 */
declare(strict_types=1);

// ---------------------------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------------------------

/**
 * O arquivo de configuração (senha do banco) fica FORA da pasta pública do site. Ordem de busca:
 * variável INTRANET_CONFIG (testes), depois intranet-dados/config.php ao lado de public_html.
 */
function config(): array
{
    static $cfg = null;
    if ($cfg !== null) {
        return $cfg;
    }
    $candidatos = array_filter([
        getenv('INTRANET_CONFIG') ?: null,
        dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? '')) . '/intranet-dados/config.php',
        dirname(__DIR__, 4) . '/intranet-dados/config.php',
    ]);
    foreach ($candidatos as $arq) {
        if (is_file($arq)) {
            $cfg = require $arq;
            break;
        }
    }
    if (!is_array($cfg)) {
        erro_servidor('Configuração da intranet não encontrada (intranet-dados/config.php).');
    }
    $cfg += [
        'schema' => 'public',
        'https' => true,
        'base' => '/intranet',
        'sessao_ociosa_min' => 30,
        'sessao_max_horas' => 12,
        'storage' => dirname($arq) . '/arquivos',
    ];
    $cfg['sessao_ociosa_min'] = min(max((int) $cfg['sessao_ociosa_min'], 5), 120);
    $cfg['sessao_max_horas'] = min(max((int) $cfg['sessao_max_horas'], 1), 24);
    return $cfg;
}

/** Dados gerados a partir de @intranet/shared no empacotamento (permissões e listas fixas). */
function compartilhado(): array
{
    static $dados = null;
    if ($dados === null) {
        $dados = json_decode((string) file_get_contents(__DIR__ . '/compartilhado.json'), true);
    }
    return $dados;
}

// ---------------------------------------------------------------------------------------------
// Banco
// ---------------------------------------------------------------------------------------------

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $c = config()['db'];
    $pdo = new PDO($c['dsn'], $c['usuario'], $c['senha'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET TIME ZONE 'UTC'");
    $pdo->exec("SET client_encoding TO 'UTF8'");
    $schema = (string) config()['schema'];
    if (!preg_match('/^[a-z_][a-z0-9_]{0,62}$/', $schema)) {
        erro_servidor('Schema inválido na configuração.');
    }
    $pdo->exec('SET search_path TO ' . $schema);
    return $pdo;
}

/** Executa e devolve todas as linhas. */
function consultar(string $sql, array $params = []): array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st->fetchAll();
}

/** Primeira linha ou null. */
function uma(string $sql, array $params = []): ?array
{
    $st = db()->prepare($sql);
    $st->execute($params);
    $l = $st->fetch();
    return $l === false ? null : $l;
}

function executar(string $sql, array $params = []): int
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st->rowCount();
}

/** Violação de chave única (23505). */
function eh_unico(Throwable $e): bool
{
    return $e instanceof PDOException && $e->getCode() === '23505';
}

/** UUID v7 (ordenável pelo tempo), o mesmo formato que o Prisma gera no modo Node. */
function uuid7(): string
{
    $ms = (int) floor(microtime(true) * 1000);
    $b = random_bytes(16);
    $b[0] = chr(($ms >> 40) & 0xff);
    $b[1] = chr(($ms >> 32) & 0xff);
    $b[2] = chr(($ms >> 24) & 0xff);
    $b[3] = chr(($ms >> 16) & 0xff);
    $b[4] = chr(($ms >> 8) & 0xff);
    $b[5] = chr($ms & 0xff);
    $b[6] = chr((ord($b[6]) & 0x0f) | 0x70);
    $b[8] = chr((ord($b[8]) & 0x3f) | 0x80);
    $h = bin2hex($b);
    return substr($h, 0, 8) . '-' . substr($h, 8, 4) . '-' . substr($h, 12, 4) . '-' . substr($h, 16, 4) . '-' . substr($h, 20);
}

function eh_uuid(mixed $v): bool
{
    return is_string($v) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/', $v) === 1;
}

// ---------------------------------------------------------------------------------------------
// Datas: o banco guarda timestamptz; a API devolve ISO 8601 em UTC, igual ao toISOString().
// ---------------------------------------------------------------------------------------------

function iso(?string $valor): ?string
{
    if ($valor === null) {
        return null;
    }
    $d = new DateTimeImmutable($valor, new DateTimeZone('UTC'));
    return $d->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z');
}

/** Milissegundos de uma data do banco (para o ?v= das imagens). */
function ms(string $valor): int
{
    return (int) (new DateTimeImmutable($valor))->format('Uv');
}

function agora_iso(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z');
}

/** Array do Postgres ("{A,B}") para array do PHP. */
function pg_array(?string $v): array
{
    if ($v === null || $v === '{}') {
        return [];
    }
    return array_map(fn ($x) => trim($x, '"'), explode(',', trim($v, '{}')));
}

// ---------------------------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------------------------

function json(mixed $dados, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR) ?: error_log("[intranet] json: " . json_last_error_msg());
    exit;
}

function erro_servidor(string $log): never
{
    error_log('[intranet] ' . $log);
    json(['erro' => 'Não foi possível concluir. Tente de novo; se continuar, avise a TI.'], 500);
}

function nao_autenticado(): never
{
    json(['erro' => 'Sua sessão terminou. Entre de novo.'], 401);
}

function negado(): never
{
    json(['erro' => 'Seu perfil não permite esta ação.'], 403);
}

/** Corpo JSON da requisição. */
function corpo_json(): array
{
    static $c = null;
    if ($c === null) {
        $c = json_decode((string) file_get_contents('php://input'), true);
        if (!is_array($c)) {
            $c = [];
        }
    }
    return $c;
}

/** Campo de texto do formulário (multipart) ou do JSON. */
function campo(string $nome): ?string
{
    $v = $_POST[$nome] ?? corpo_json()[$nome] ?? null;
    if (is_array($v) || $v === null) {
        return null;
    }
    return (string) $v;
}

/** Campo com vários valores (checkboxes "unidades", "diasAtendimento"). */
function campos(string $nome): array
{
    $v = $_POST[$nome] ?? corpo_json()[$nome] ?? [];
    return array_values(array_map('strval', is_array($v) ? $v : [$v]));
}

function marcado(string $nome): bool
{
    return campo($nome) === 'on';
}

function param(string $nome): ?string
{
    $v = $_GET[$nome] ?? null;
    return is_string($v) ? $v : null;
}

/** IP do cliente. Na hospedagem compartilhada o Apache recebe a conexão direto. */
function ip_cliente(): ?string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : null;
}

function agente_cliente(): ?string
{
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    return $ua === '' ? null : mb_substr($ua, 0, 300);
}

function https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'
        || ($_SERVER['SERVER_PORT'] ?? '') === '443';
}
