<?php
/**
 * Gestão de grupos do chat (só quem é administrador DAQUELE grupo).
 *
 * O administrador do grupo é o participante com role_no_grupo = 'OWNER' (quem criou o grupo e quem
 * foi promovido depois; pode haver vários). É independente do perfil na intranet: um Administrador
 * da intranet que não esteja no grupo, ou esteja como participante comum, não gerencia nada.
 * Toda ação aqui confere isso no servidor; esconder o botão na tela é só aparência.
 * Usa as funções de chat.php (carregado antes).
 */
declare(strict_types=1);

/** Encerra uma ação de gestão com erro, desfazendo o que estiver aberto. */
function chat_grupo_falhar(string $msg, int $status = 200): void
{
    if (db()->inTransaction()) {
        db()->rollBack();
    }
    json(['erro' => $msg], $status);
}

/**
 * Início de toda ação de gestão: confere a sessão, que a conversa é um grupo do qual a pessoa
 * participa e que ela é administradora dele. Abre a transação e tranca as linhas dos participantes
 * (dois administradores agindo ao mesmo tempo não conseguem, por exemplo, deixar o grupo sem
 * administrador). Quem chama termina com db()->commit().
 *
 * @return array{0: array, 1: string, 2: array<string,string>} [usuário, id do grupo, papel de cada participante]
 */
function chat_grupo_abrir(): array
{
    $eu = exigir('chat:use');
    $cid = chat_id_param();
    chat_membro($cid, $eu['id']); // quem não participa recebe "não encontrada"
    $c = uma('SELECT tipo FROM conversations WHERE id = ?', [$cid]);
    if (!$c || $c['tipo'] !== 'GROUP') {
        json(['erro' => 'Conversa direta não tem administradores nem configurações de grupo.']);
    }
    db()->beginTransaction();
    $papeis = [];
    foreach (consultar('SELECT user_id, role_no_grupo FROM conversation_members WHERE conversation_id = ? FOR UPDATE', [$cid]) as $l) {
        $papeis[$l['user_id']] = $l['role_no_grupo'];
    }
    if (!isset($papeis[$eu['id']])) {
        chat_grupo_falhar('Conversa não encontrada.', 404);
    }
    if ($papeis[$eu['id']] !== 'OWNER') {
        chat_grupo_falhar('Só administradores do grupo podem fazer isso.', 403);
    }
    return [$eu, $cid, $papeis];
}

/** Administradores que ainda têm conta ativa (quem foi desligado não conta como administrador). */
function chat_grupo_admins_ativos(string $cid): int
{
    return (int) uma(
        "SELECT count(*) AS n FROM conversation_members cm JOIN users u ON u.id = cm.user_id
          WHERE cm.conversation_id = ? AND cm.role_no_grupo = 'OWNER' AND u.status = 'active' AND u.anonymized_at IS NULL",
        [$cid],
    )['n'];
}

function chat_grupo_usuario_alvo(array $papeis): string
{
    $alvo = campo('userId');
    if (!eh_uuid($alvo) || !isset($papeis[$alvo])) {
        chat_grupo_falhar('Essa pessoa não participa do grupo.');
    }
    return $alvo;
}

function chat_acao_grupo_nome(): void
{
    [$eu, $cid] = chat_grupo_abrir();
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 2, 80, 'Dê um nome ao grupo');
    if ($v->falhou()) {
        chat_grupo_falhar($v->erros['nome']);
    }
    $antes = uma('SELECT nome FROM conversations WHERE id = ?', [$cid])['nome'] ?? null;
    executar('UPDATE conversations SET nome = ? WHERE id = ?', [$nome, $cid]);
    db()->commit();
    auditar($eu['id'], 'EDITAR', 'Grupo de chat', $cid, ['nome' => $antes], ['nome' => $nome]);
    json(['ok' => 'Nome do grupo atualizado.', 'nome' => $nome]);
}

/** Foto do grupo. Campo `fotoAcao`: nova (arquivo em `foto`) | remover. */
function chat_acao_grupo_foto(): void
{
    [$eu, $cid] = chat_grupo_abrir();
    $acao = campo('fotoAcao');
    if (!in_array($acao, ['nova', 'remover'], true)) {
        chat_grupo_falhar('Ação de foto inválida.');
    }
    $antes = uma('SELECT avatar_key FROM conversations WHERE id = ?', [$cid])['avatar_key'] ?? null;
    $chave = null;
    if ($acao === 'nova') {
        $nova = gravar_imagem('grupo', 'foto');
        if (isset($nova['erro'])) {
            chat_grupo_falhar($nova['erro']);
        }
        $chave = $nova['chave'];
    }
    try {
        executar('UPDATE conversations SET avatar_key = ? WHERE id = ?', [$chave, $cid]);
        db()->commit();
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        remover_arquivo($chave);
        throw $e;
    }
    remover_arquivo($antes);
    auditar($eu['id'], 'EDITAR', 'Grupo de chat', $cid, null, ['foto' => $acao === 'nova' ? 'trocada' : 'removida']);
    json([
        'ok' => $acao === 'nova' ? 'Foto do grupo atualizada.' : 'Foto do grupo removida.',
        'avatarUrl' => chat_url_grupo($cid, $chave),
    ]);
}

function chat_acao_grupo_adicionar(): void
{
    [$eu, $cid, $papeis] = chat_grupo_abrir();
    $pedidos = array_values(array_unique(array_filter((array) (corpo_json()['userIds'] ?? []), 'eh_uuid')));
    if (!$pedidos) {
        chat_grupo_falhar('Escolha ao menos uma pessoa.');
    }
    if (count($pedidos) > CHAT_MAX_GRUPO) {
        chat_grupo_falhar('Escolha no máximo ' . CHAT_MAX_GRUPO . ' pessoas de uma vez.');
    }
    // Só quem existe e está ativo; quem já está no grupo não entra duas vezes.
    $validos = array_column(consultar(
        "SELECT id FROM users WHERE id = ANY(?::uuid[]) AND status = 'active' AND anonymized_at IS NULL",
        [pg_uuids($pedidos)],
    ), 'id');
    $novos = array_values(array_filter($validos, fn ($id) => !isset($papeis[$id])));
    if (!$novos) {
        chat_grupo_falhar('Essas pessoas já estão no grupo ou não estão disponíveis.');
    }
    if (count($papeis) + count($novos) > CHAT_MAX_GRUPO) {
        chat_grupo_falhar('O grupo pode ter no máximo ' . CHAT_MAX_GRUPO . ' pessoas.');
    }
    foreach ($novos as $id) {
        // last_read_at = agora: quem entra enxerga o histórico, mas ele não vira centenas de "não lidas".
        executar(
            "INSERT INTO conversation_members (conversation_id, user_id, role_no_grupo, last_read_at)
             VALUES (?, ?, 'MEMBER', now()) ON CONFLICT (conversation_id, user_id) DO NOTHING",
            [$cid, $id],
        );
    }
    db()->commit();
    auditar($eu['id'], 'EDITAR', 'Grupo de chat', $cid, null, ['adicionou' => $novos]);
    json([
        'ok' => count($novos) === 1 ? '1 pessoa adicionada.' : count($novos) . ' pessoas adicionadas.',
        'adicionados' => count($novos),
        'ignorados' => count($pedidos) - count($novos),
    ]);
}

function chat_acao_grupo_remover(): void
{
    [$eu, $cid, $papeis] = chat_grupo_abrir();
    $alvo = chat_grupo_usuario_alvo($papeis);
    if ($alvo === $eu['id']) {
        chat_grupo_falhar('Você não pode se remover do grupo por aqui. Promova outra pessoa a administradora antes de deixar a função.');
    }
    // Só sai da lista de participantes: as mensagens e os arquivos da pessoa continuam no histórico.
    executar('DELETE FROM conversation_members WHERE conversation_id = ? AND user_id = ?', [$cid, $alvo]);
    db()->commit();
    auditar($eu['id'], 'EDITAR', 'Grupo de chat', $cid, null, ['removeu' => $alvo]);
    json(['ok' => 'Pessoa removida do grupo.']);
}

/** Promove a administrador (`admin` = true) ou tira a função (`admin` = false). */
function chat_acao_grupo_admin(): void
{
    [$eu, $cid, $papeis] = chat_grupo_abrir();
    $alvo = chat_grupo_usuario_alvo($papeis);
    $b = corpo_json()['admin'] ?? null;
    if (!is_bool($b)) {
        chat_grupo_falhar('Pedido inválido.');
    }
    $ehAdmin = $papeis[$alvo] === 'OWNER';
    if ($b === $ehAdmin) {
        chat_grupo_falhar($b ? 'Essa pessoa já é administradora.' : 'Essa pessoa não é administradora.');
    }
    if (!$b && chat_grupo_admins_ativos($cid) <= 1) {
        chat_grupo_falhar('O grupo precisa ter ao menos um administrador. Promova outra pessoa antes de deixar a função.');
    }
    executar(
        'UPDATE conversation_members SET role_no_grupo = ?::group_role WHERE conversation_id = ? AND user_id = ?',
        [$b ? 'OWNER' : 'MEMBER', $cid, $alvo],
    );
    db()->commit();
    auditar($eu['id'], 'EDITAR', 'Grupo de chat', $cid, null, [$b ? 'promoveu' : 'rebaixou' => $alvo]);
    json(['ok' => $b
        ? 'Agora é administrador do grupo.'
        : ($alvo === $eu['id'] ? 'Você deixou de ser administrador.' : 'Função de administrador removida.')]);
}


/**
 * Exclui o grupo inteiro, de vez: participantes, mensagens, anexos (arquivos incluídos) e a foto.
 * Só administrador DAQUELE grupo. Fica só o registro de auditoria de que o grupo foi excluído
 * (nome e quantidade de participantes), nunca o conteúdo das conversas.
 */
function chat_acao_grupo_excluir(): void
{
    [$eu, $cid, $papeis] = chat_grupo_abrir();
    $g = uma('SELECT nome, avatar_key FROM conversations WHERE id = ?', [$cid]);
    $arquivos = array_column(consultar(
        'SELECT a.object_key FROM message_attachments a JOIN messages m ON m.id = a.message_id WHERE m.conversation_id = ?',
        [$cid],
    ), 'object_key');
    try {
        // As mensagens, os anexos e os participantes saem junto (ON DELETE CASCADE).
        executar('DELETE FROM conversations WHERE id = ?', [$cid]);
        db()->commit();
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        throw $e;
    }
    foreach ($arquivos as $chave) {
        remover_arquivo($chave);
    }
    remover_arquivo($g['avatar_key'] ?? null);
    auditar($eu['id'], 'EXCLUIR', 'Grupo de chat', $cid, ['nome' => $g['nome'] ?? null, 'participantes' => count($papeis)]);
    json(['ok' => 'Grupo excluído.']);
}
