<?php
/**
 * API da Intranet Raio Som para hospedagem sem Node (só PHP). Única porta de entrada:
 *   GET  /intranet/api/?r=<rota>   dados (sempre com sessão, exceto "ramal-ti")
 *   POST /intranet/api/?r=<ação>   ações (login, cadastros...)
 *
 * Proteções gerais aqui; as regras de cada ação ficam em _lib/.
 * Autor: Eduardo Dorneles.
 */
declare(strict_types=1);

require __DIR__ . '/_lib/nucleo.php';
require __DIR__ . '/_lib/sessao.php';
require __DIR__ . '/_lib/validar.php';
require __DIR__ . '/_lib/arquivos.php';
require __DIR__ . '/_lib/leitura.php';
require __DIR__ . '/_lib/acoes-auth.php';
require __DIR__ . '/_lib/acoes-admin.php';
require __DIR__ . '/_lib/importar.php';
require __DIR__ . '/_lib/chat.php';
require __DIR__ . '/_lib/chat-grupo.php';
require __DIR__ . '/_lib/texto-rico.php';
require __DIR__ . '/_lib/mural.php';
require __DIR__ . '/_lib/relatorio-chat.php';

ini_set('display_errors', '0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');

set_exception_handler(function (Throwable $e): void {
    erro_servidor(get_class($e) . ': ' . $e->getMessage() . ' em ' . $e->getFile() . ':' . $e->getLine());
});

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$r = param('r') ?? '';

// Imagens são pedidas pelo <img>, que não manda cabeçalhos próprios: só GET e só com sessão.
if ($r === 'arquivo' && $metodo === 'GET') {
    servir_arquivo();
}
if ($r === 'chat-arquivo' && $metodo === 'GET') {
    chat_servir_anexo();
}
if ($r === 'post-midia' && $metodo === 'GET') {
    mural_servir_midia();
}

// Todo o resto exige o cabeçalho X-Intranet. Um site de fora não consegue mandá-lo sem a
// permissão do servidor (CORS), então formulários forjados em outro domínio não passam (CSRF).
if (($_SERVER['HTTP_X_INTRANET'] ?? '') !== '1') {
    json(['erro' => 'Requisição recusada.'], 403);
}
// E se o navegador disser de onde veio, tem de ser daqui mesmo.
$origem = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origem !== '' && parse_url($origem, PHP_URL_HOST) !== parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) {
    json(['erro' => 'Requisição recusada.'], 403);
}

if ($metodo === 'GET') {
    rota_leitura($r);
}
if ($metodo !== 'POST') {
    json(['erro' => 'Método não permitido.'], 405);
}

match ($r) {
    'login' => acao_login(),
    'sair' => acao_sair(),
    'trocar-senha' => acao_trocar_senha(),
    'foto' => acao_foto(false),
    'foto-remover' => acao_foto(true),
    'perfil-editar' => acao_perfil_editar(),
    'convenio-salvar' => salvar_convenio(),
    'convenio-excluir' => excluir_convenio(),
    'medico-salvar' => salvar_medico(),
    'medico-excluir' => excluir_medico(),
    'equipe-salvar' => salvar_equipe_membro(),
    'equipe-excluir' => excluir_equipe_membro(),
    'ramal-salvar' => salvar_ramal(),
    'ramal-excluir' => excluir_ramal(),
    'celular-salvar' => salvar_celular(),
    'celular-excluir' => excluir_celular(),
    'sobreaviso-salvar' => salvar_sobreaviso(),
    'sobreaviso-excluir' => excluir_sobreaviso(),
    'servico-salvar' => salvar_servico(),
    'evento-salvar' => salvar_evento(),
    'evento-excluir' => excluir_evento(),
    'banner-salvar' => salvar_banner(),
    'banner-excluir' => excluir_banner(),
    'usuario-criar' => criar_usuario(),
    'usuario-editar' => editar_usuario(),
    'usuario-resetar' => resetar_senha_usuario(),
    'usuario-desligar' => desligar_usuario(),
    'usuario-reativar' => reativar_usuario(),
    'importar' => acao_importar(),
    'chat-enviar' => chat_acao_enviar(),
    'chat-editar' => chat_acao_editar(),
    'chat-apagar' => chat_acao_apagar(),
    'chat-lido' => chat_acao_lido(),
    'chat-direta' => chat_acao_direta(),
    'chat-grupo' => chat_acao_grupo(),
    'chat-grupo-nome' => chat_acao_grupo_nome(),
    'chat-grupo-foto' => chat_acao_grupo_foto(),
    'chat-grupo-adicionar' => chat_acao_grupo_adicionar(),
    'chat-grupo-remover' => chat_acao_grupo_remover(),
    'chat-grupo-admin' => chat_acao_grupo_admin(),
    'chat-grupo-excluir' => chat_acao_grupo_excluir(),
    'mural-publicar' => mural_acao_publicar(),
    'mural-editar' => mural_acao_editar(),
    'mural-excluir' => mural_acao_excluir(),
    'mural-reagir' => mural_acao_reagir(),
    'mural-comentar' => mural_acao_comentar(),
    'mural-comentario-apagar' => mural_acao_apagar_comentario(),
    default => json(['erro' => 'Ação desconhecida.'], 404),
};
