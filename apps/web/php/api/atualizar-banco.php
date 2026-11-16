<?php
/**
 * Atualiza o banco (sem digitar senha): usa a conexão que a intranet já tem no config.php.
 *
 * Como usar:
 *   1. Crie o arquivo intranet-dados/atualizar-banco.txt (FORA de public_html), pode ficar vazio.
 *   2. Abra https://raiosom.com.br/intranet/api/atualizar-banco.php
 *   3. O arquivo-chave é apagado sozinho. Depois APAGUE este arquivo do servidor.
 *
 * Sem o arquivo-chave, esta página não faz nada.
 */
declare(strict_types=1);

header('Content-Type: text/plain; charset=utf-8');
header('X-Robots-Tag: noindex');

require __DIR__ . '/_lib/nucleo.php';

$chave = dirname((string) ($_SERVER['DOCUMENT_ROOT'] ?? '')) . '/intranet-dados/atualizar-banco.txt';
if (!is_file($chave)) {
    echo "Nada a fazer: não existe $chave.\nCrie esse arquivo (pode ser vazio) e abra esta página de novo.\n";
    exit;
}

$passos = [
    'Categoria Reconhecimento' => "ALTER TYPE \"post_categoria\" ADD VALUE IF NOT EXISTS 'RECONHECIMENTO'",
    'Resposta no chat' => 'ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "reply_to_id" BIGINT',
];

$falhou = false;
foreach ($passos as $nome => $sql) {
    try {
        executar($sql, []);
        echo "OK: $nome\n";
    } catch (Throwable $e) {
        $falhou = true;
        echo "ERRO em $nome: " . preg_replace('/password=\S+/i', 'password=***', $e->getMessage()) . "\n";
    }
}

if ($falhou) {
    echo "\nAlgum passo falhou; o arquivo-chave foi mantido. Me envie esta mensagem.\n";
    exit;
}
@unlink($chave);
echo "\nBanco atualizado. Agora APAGUE api/atualizar-banco.php do servidor.\n";
