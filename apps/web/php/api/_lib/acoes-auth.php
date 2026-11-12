<?php
/** Login, saída e troca de senha (mesmas regras de apps/web/src/lib/actions/auth.ts). */
declare(strict_types=1);

const MSG_INVALIDO = 'Usuário ou senha inválidos.';

function acao_login()
{
    $username = mb_strtolower(trim((string) campo('username')));
    $senha = (string) campo('password');
    if ($username === '' || mb_strlen($username) > 64 || $senha === '' || strlen($senha) > 256) {
        json(['erro' => MSG_INVALIDO]);
    }

    $ip = ip_cliente();
    if (login_bloqueado($username, $ip)) {
        auditar(null, 'BLOQUEIO_LOGIN', 'Usuário', $username);
        json(['erro' => 'Muitas tentativas erradas. Aguarde ' . JANELA_BLOQUEIO_MIN . ' minutos ou fale com a TI.']);
    }

    $u = uma('SELECT id, password_hash, status, anonymized_at, must_change_password FROM users WHERE username = ?', [$username]);
    // Confere a senha SEMPRE (contra um hash de mentira se o usuário não existe): o tempo de
    // resposta não revela quais usuários existem.
    $confere = verificar_senha($u['password_hash'] ?? hash_falso(), $senha);
    $ativo = $u && $u['status'] === 'active' && $u['anonymized_at'] === null;
    if (!$u || !$confere || !$ativo) {
        registrar_tentativa($username, $ip, false);
        auditar($u['id'] ?? null, 'FALHA_LOGIN', 'Usuário', $u['id'] ?? $username);
        json(['erro' => MSG_INVALIDO]);
    }

    registrar_tentativa($username, $ip, true);
    abrir_sessao($u['id']);
    executar('UPDATE users SET last_login_at = now() WHERE id = ?', [$u['id']]);
    auditar($u['id'], 'ENTRAR', 'Usuário', $u['id']);
    json(['ok' => true, 'trocarSenha' => (bool) $u['must_change_password']]);
}

function acao_sair()
{
    $s = sessao_valida();
    fechar_sessao_atual();
    if ($s) {
        auditar($s['user']['id'], 'SAIR', 'Usuário', $s['user']['id']);
    }
    json(['ok' => true]);
}

function acao_trocar_senha()
{
    // Única ação permitida a quem ainda está com a senha temporária.
    $s = sessao_valida();
    if (!$s) {
        nao_autenticado();
    }
    $u = $s['user'];
    $atual = (string) campo('currentPassword');
    $nova = (string) campo('newPassword');
    $min = (int) compartilhado()['limites']['PASSWORD_MIN_LENGTH'];
    if ($atual === '') {
        json(['campos' => ['currentPassword' => 'Informe a senha atual']]);
    }
    if (mb_strlen($nova) < $min) {
        json(['campos' => ['newPassword' => "A senha precisa ter pelo menos $min caracteres"]]);
    }
    if (strlen($nova) > 256) {
        json(['campos' => ['newPassword' => 'Senha longa demais']]);
    }
    if ($nova === $atual) {
        json(['campos' => ['newPassword' => 'A nova senha precisa ser diferente da atual']]);
    }
    // Trocar a senha é ação sensível: a senha atual é exigida de novo e conta como tentativa.
    $ip = ip_cliente();
    if (login_bloqueado($u['username'], $ip)) {
        json(['erro' => 'Muitas tentativas erradas. Aguarde ' . JANELA_BLOQUEIO_MIN . ' minutos.']);
    }
    if (!verificar_senha($u['password_hash'], $atual)) {
        registrar_tentativa($u['username'], $ip, false);
        json(['campos' => ['currentPassword' => 'A senha atual não confere']]);
    }
    executar(
        'UPDATE users SET password_hash = ?, must_change_password = false, updated_at = now() WHERE id = ?',
        [hash_senha($nova), $u['id']],
    );
    // Derruba as OUTRAS sessões da pessoa (a atual continua).
    revogar_sessoes($u['id'], $s['sessaoId']);
    auditar($u['id'], 'TROCAR_SENHA', 'Usuário', $u['id']);
    json(['ok' => 'Senha trocada.']);
}

/** Foto de perfil (cada um troca a própria). */
function acao_foto(bool $remover)
{
    $u = exigir('profile:update:own');
    $antes = $u['avatar_key'];
    if ($remover) {
        executar('UPDATE users SET avatar_key = NULL, updated_at = now() WHERE id = ?', [$u['id']]);
        remover_arquivo($antes);
        json([]);
    }
    $nova = gravar_imagem('avatar', 'foto');
    if (isset($nova['erro'])) {
        json(['erro' => $nova['erro']]);
    }
    executar('UPDATE users SET avatar_key = ?, updated_at = now() WHERE id = ?', [$nova['chave'], $u['id']]);
    remover_arquivo($antes);
    auditar($u['id'], 'EDITAR', 'Usuário', $u['id'], null, ['nome' => $u['nome'], 'foto' => 'trocada']);
    json([]);
}

/** Telefone do perfil: opcional; números, espaço, parênteses, + e -, com 3 a 11 dígitos (ramal ou DDD + número). */
function perfil_telefone(Validador $v, ?string $valor): ?string
{
    $t = trim((string) $valor);
    if ($t === '') {
        return null;
    }
    $digitos = strlen((string) preg_replace('/\D+/', '', $t));
    if (mb_strlen($t) > 30 || !preg_match('/^[0-9 ()+\-]+$/', $t) || $digitos < 3 || $digitos > 11) {
        $v->erroPublico('telefone', 'Telefone inválido. Use o DDD e o número');
    }
    return $t;
}

/**
 * "Editar perfil": a pessoa muda o PRÓPRIO nome, e-mail, telefone e foto. Quem é "a pessoa" vem
 * sempre da sessão, nunca do pedido, então não há como alterar o cadastro de outro usuário por aqui.
 * Perfil (cargo de acesso), usuário, setor e senha não passam por esta rota.
 *
 * O e-mail é só um dado de contato: o login é pelo usuário (username) e não há provedor externo de
 * autenticação, então trocar o e-mail não mexe no acesso. Só precisa continuar único.
 * Campo `fotoAcao`: nova (arquivo em `foto`) | remover | manter.
 */
function acao_perfil_editar()
{
    $u = exigir('profile:update:own');
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 3, 120, 'Informe o nome completo');
    $email = $v->emailOpcional('email', campo('email'));
    $telefone = perfil_telefone($v, campo('telefone'));
    $fotoAcao = campo('fotoAcao') ?? 'manter';
    if (!in_array($fotoAcao, ['nova', 'remover', 'manter'], true)) {
        $v->erroPublico('foto', 'Ação de foto inválida');
    }
    $v->responderSeFalhou();

    if ($email !== null && uma('SELECT 1 AS ok FROM users WHERE email = ? AND id <> ?', [$email, $u['id']])) {
        json(['erros' => ['email' => 'Esse e-mail já está em uso por outra pessoa']]);
    }

    $nova = null;
    if ($fotoAcao === 'nova') {
        $nova = gravar_imagem('avatar', 'foto');
        if (isset($nova['erro'])) {
            json(['erros' => ['foto' => $nova['erro']]]);
        }
    }
    $chaveFoto = $fotoAcao === 'nova' ? $nova['chave'] : ($fotoAcao === 'remover' ? null : $u['avatar_key']);
    try {
        executar(
            'UPDATE users SET nome = ?, email = ?, telefone_interno = ?, avatar_key = ?, updated_at = now() WHERE id = ?',
            [$nome, $email, $telefone, $chaveFoto, $u['id']],
        );
    } catch (Throwable $e) {
        if ($nova) {
            remover_arquivo($nova['chave']);
        }
        if (eh_unico($e)) {
            json(['erros' => ['email' => 'Esse e-mail já está em uso por outra pessoa']]);
        }
        throw $e;
    }
    if ($fotoAcao !== 'manter') {
        remover_arquivo($u['avatar_key']);
    }

    $campos = array_keys(array_filter([
        'nome' => $nome !== $u['nome'],
        'email' => $email !== $u['email'],
        'telefone' => $telefone !== $u['telefone_interno'],
        'foto' => $fotoAcao !== 'manter',
    ]));
    auditar($u['id'], 'EDITAR', 'Usuário', $u['id'], ['nome' => $u['nome']], ['nome' => $nome, 'campos' => $campos]);

    $novo = uma(
        'SELECT u.*, s.nome AS setor_nome, s.sigla AS setor_sigla, s.unidade AS setor_unidade
           FROM users u LEFT JOIN setores s ON s.id = u.setor_id WHERE u.id = ?',
        [$u['id']],
    );
    json(['ok' => 'Perfil atualizado.', 'user' => usuario_da_sessao($novo)]);
}
