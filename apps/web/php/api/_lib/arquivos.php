<?php
/**
 * Imagens enviadas (fotos de perfil e de médicos, logos de convênio, banners). Ficam FORA da
 * pasta pública, em intranet-dados/arquivos, e só saem pela rota ?r=arquivo, que exige login.
 * O tipo vem dos primeiros bytes do arquivo, nunca do nome nem do que o navegador diz.
 */
declare(strict_types=1);

const TIPOS_DE_ARQUIVO = ['avatar', 'medico', 'equipe', 'convenio', 'banner', 'chat', 'post', 'grupo'];
const LIMITE_IMAGEM = 2 * 1024 * 1024;

function tipo_pela_assinatura(string $bytes): ?string
{
    if (strncmp($bytes, "\x89PNG\r\n\x1a\n", 8) === 0) {
        return 'image/png';
    }
    if (strncmp($bytes, "\xff\xd8\xff", 3) === 0) {
        return 'image/jpeg';
    }
    if (strncmp($bytes, 'RIFF', 4) === 0 && substr($bytes, 8, 4) === 'WEBP') {
        return 'image/webp';
    }
    return null;
}

function raiz_arquivos(): string
{
    return rtrim((string) config()['storage'], '/\\');
}

/** Caminho no disco para a chave "tipo/uuid"; null se a chave tentar sair da pasta. */
function caminho_da_chave(string $chave): ?string
{
    $partes = explode('/', $chave);
    if (count($partes) !== 2 || !in_array($partes[0], TIPOS_DE_ARQUIVO, true) || !eh_uuid($partes[1])) {
        return null;
    }
    return raiz_arquivos() . '/' . $partes[0] . '/' . $partes[1];
}

/** URL de um arquivo. `v` muda a cada troca, então o navegador não mostra o antigo. */
function url_arquivo(string $tipo, string $id, string $versao): string
{
    return rtrim((string) config()['base'], '/') . '/api/?r=arquivo&tipo=' . $tipo . '&id=' . $id . '&v=' . ms($versao);
}

/**
 * Grava a imagem do campo de upload. ['chave' => 'tipo/uuid'] ou ['erro' => mensagem].
 */
function gravar_imagem(string $tipo, string $campoUpload): array
{
    $f = $_FILES[$campoUpload] ?? null;
    if (!$f || ($f['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return ['erro' => 'Escolha a imagem.'];
    }
    if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE || $f['size'] > LIMITE_IMAGEM) {
        return ['erro' => 'Imagem muito grande (máximo 2 MB).'];
    }
    if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name']) || $f['size'] === 0) {
        return ['erro' => 'Não foi possível receber a imagem. Tente de novo.'];
    }
    $bytes = (string) file_get_contents($f['tmp_name']);
    if (!tipo_pela_assinatura($bytes)) {
        return ['erro' => 'Use uma imagem PNG, JPG ou WebP.'];
    }
    $chave = $tipo . '/' . uuid7();
    $destino = caminho_da_chave($chave);
    $pasta = dirname((string) $destino);
    if (!is_dir($pasta) && !mkdir($pasta, 0750, true) && !is_dir($pasta)) {
        error_log('[intranet] não consegui criar ' . $pasta);
        return ['erro' => 'Não foi possível guardar a imagem.'];
    }
    if (file_put_contents((string) $destino, $bytes, LOCK_EX) === false) {
        return ['erro' => 'Não foi possível guardar a imagem.'];
    }
    return ['chave' => $chave];
}

function remover_arquivo(?string $chave): void
{
    $c = $chave ? caminho_da_chave($chave) : null;
    if ($c && is_file($c)) {
        @unlink($c);
    }
}

/**
 * Troca de imagem de um formulário: campo "<nome>Acao" = nova | remover | manter.
 * Devolve ['chave' => nova chave | null] (null = remover), [] (manter) ou ['erro' => ...].
 */
function trocar_imagem(string $tipo, string $campo): array
{
    $acao = campo($campo . 'Acao') ?? 'manter';
    if ($acao === 'remover') {
        return ['chave' => null];
    }
    if ($acao === 'nova') {
        return gravar_imagem($tipo, $campo);
    }
    return [];
}

/** Serve um arquivo (só para quem está logado). */
function servir_arquivo()
{
    $s = sessao_valida();
    if (!$s || $s['user']['must_change_password']) {
        http_response_code(401);
        exit;
    }
    $tipo = param('tipo') ?? '';
    $id = param('id') ?? '';
    // Os anexos do chat saem por chat-arquivo (que confere se a pessoa participa da conversa).
    if ($tipo === 'chat' || $tipo === 'post' || !in_array($tipo, TIPOS_DE_ARQUIVO, true) || !eh_uuid($id)) {
        http_response_code(404);
        exit;
    }
    $params = [$id];
    if ($tipo === 'grupo') {
        // Foto de grupo: só para quem participa dele (quem não participa recebe 404).
        $params = [$id, $s['user']['id']];
    }
    $sql = [
        'grupo' => 'SELECT c.avatar_key AS k FROM conversations c JOIN conversation_members m ON m.conversation_id = c.id WHERE c.id = ? AND m.user_id = ?',
        'avatar' => 'SELECT avatar_key AS k FROM users WHERE id = ?',
        'medico' => 'SELECT foto_key AS k FROM medicos WHERE id = ?',
        'equipe' => 'SELECT foto_key AS k FROM equipe_membros WHERE id = ?',
        'convenio' => 'SELECT logo_key AS k FROM convenios WHERE id = ?',
        'banner' => 'SELECT imagem_key AS k FROM banners WHERE id = ?',
    ][$tipo];
    $chave = uma($sql, $params)['k'] ?? null;
    $caminho = $chave ? caminho_da_chave($chave) : null;
    $bytes = $caminho && is_file($caminho) ? (string) file_get_contents($caminho) : '';
    $mime = tipo_pela_assinatura($bytes);
    if (!$mime) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . strlen($bytes));
    header('X-Content-Type-Options: nosniff');
    // Privado: só este navegador guarda; a URL tem ?v=, então pode ficar em cache.
    header('Cache-Control: private, max-age=31536000, immutable');
    echo $bytes;
    exit;
}
