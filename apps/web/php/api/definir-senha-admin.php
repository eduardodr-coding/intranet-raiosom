<?php
/**
 * Define a senha do administrador (admin.intranet), criando a conta se ela não existir. Serve para
 * o primeiro acesso e para quando esquecerem a senha de todos os administradores.
 *
 * Como usar:
 *   1. Crie o arquivo intranet-dados/nova-senha-admin.txt (FORA de public_html) com a nova senha na
 *      primeira linha (mínimo 10 caracteres).
 *   2. Abra https://raiosom.com.br/intranet/api/definir-senha-admin.php
 *   3. O arquivo com a senha é apagado sozinho. A pessoa troca a senha no primeiro acesso.
 *
 * Sem o arquivo, esta página não faz nada: abrir o endereço sozinho não muda nenhuma senha.
 * Depois de usar, apague este arquivo do servidor.
 */
declare(strict_types=1);

header('Content-Type: text/plain; charset=utf-8');
header('X-Robots-Tag: noindex');

require __DIR__ . '/_lib/nucleo.php';
require __DIR__ . '/_lib/sessao.php';

const USUARIO_ADMIN = 'admin.intranet';

function saida(string $m): void
{
    echo $m . "\n";
    exit;
}

$dados = dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? '')) . '/intranet-dados';
$arquivo = $dados . '/nova-senha-admin.txt';
if (!is_file($arquivo)) {
    saida("Nada a fazer: não existe $arquivo.\nCrie esse arquivo (com a nova senha na primeira linha) e abra esta página de novo.");
}
$linhas = preg_split('/\R/', (string) file_get_contents($arquivo));
$senha = rtrim($linhas[0] ?? '', "\r\n");
if (mb_strlen($senha) < 10) {
    saida('A senha do arquivo tem menos de 10 caracteres. Corrija o arquivo e tente de novo.');
}

try {
    $u = uma('SELECT id FROM users WHERE username = ?', [USUARIO_ADMIN]);
    if ($u) {
        executar(
            "UPDATE users SET password_hash = ?, must_change_password = true, role = 'ADMIN', status = 'active',
                    disabled_at = NULL, updated_at = now() WHERE id = ?",
            [hash_senha($senha), $u['id']],
        );
        revogar_sessoes($u['id']);
        $id = $u['id'];
        $acao = 'senha redefinida';
    } else {
        $id = uuid7();
        executar(
            "INSERT INTO users (id, nome, username, role, cargo, password_hash, must_change_password, updated_at)
             VALUES (?, 'Administrador', ?, 'ADMIN', 'Administrador', ?, true, now())",
            [$id, USUARIO_ADMIN, hash_senha($senha)],
        );
        $acao = 'conta criada';
    }
    auditar($id, 'RESETAR_SENHA', 'Usuário', $id, null, ['nome' => 'Administrador', 'origem' => 'arquivo no servidor']);
} catch (Throwable $e) {
    error_log('[intranet][definir-senha-admin] ' . $e->getMessage());
    saida('Não consegui gravar no banco (confira o config.php). Detalhe: ' . preg_replace('/password=\S+/i', 'password=***', $e->getMessage()));
}

@unlink($arquivo);
saida(
    USUARIO_ADMIN . ": $acao.\n" .
    (is_file($arquivo) ? "ATENÇÃO: não consegui apagar $arquivo. Apague esse arquivo agora.\n" : "O arquivo com a senha foi apagado.\n") .
    "Entre em https://raiosom.com.br/intranet/ com essa senha; o sistema vai pedir para trocá-la.\n" .
    'Agora APAGUE este arquivo (api/definir-senha-admin.php) do servidor.'
);
