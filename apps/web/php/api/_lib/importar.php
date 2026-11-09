<?php
/**
 * Importação de usuários por planilha. O navegador lê o .xlsx/.csv e manda só as linhas; aqui
 * repetimos as regras de packages/shared/src/importar-usuarios.ts (planejarImportacao) e criamos
 * as contas. Cada conta nasce com TROCA DE SENHA OBRIGATÓRIA no primeiro acesso.
 */
declare(strict_types=1);

const IMPORTACAO_MAX_LINHAS = 500;

/** Sem acento, minúsculas, sem espaços nas pontas (como normalizarBusca do front). */
function normalizar(string $s): string
{
    // Sem depender da extensão intl (nem sempre existe na hospedagem): mapa dos acentos usados.
    static $mapa = null;
    $mapa ??= array_combine(
        mb_str_split('áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ'),
        str_split('aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'),
    );
    return mb_strtolower(trim(strtr($s, $mapa)));
}

function usuario_do_nome(string $nome): string
{
    $partes = array_values(array_filter(
        preg_split('/\s+/', (string) preg_replace('/[^a-z0-9 ]/', '', normalizar($nome))),
        fn ($p) => $p !== '' && !in_array($p, ['da', 'de', 'do', 'das', 'dos', 'e'], true),
    ));
    if (!$partes) {
        return '';
    }
    return count($partes) === 1 ? $partes[0] : $partes[0] . '.' . $partes[count($partes) - 1];
}

/** "MARIA DA SILVA" -> "Maria da Silva". Texto que já tem minúsculas fica como está. */
function para_titulo(string $t): string
{
    if ($t !== mb_strtoupper($t)) {
        return $t;
    }
    $r = (string) preg_replace_callback(
        "/(^|[\\s(\\-'\\/])(\\p{Ll})/u",
        fn ($m) => $m[1] . mb_strtoupper($m[2]),
        mb_strtolower($t),
    );
    return (string) preg_replace_callback('/ (Da|De|Do|Das|Dos|E)(?= )/u', fn ($m) => mb_strtolower($m[0]), $r);
}

/** Nome sem acento, minúsculas e espaços a mais (mesma ideia de chaveDoNome do front). */
function chave_do_nome(string $nome): string
{
    return trim((string) preg_replace('/\s+/', ' ', (string) preg_replace('/[^a-z0-9 ]/', '', normalizar($nome))));
}

function acao_importar()
{
    $user = exigir('user:create');
    $linhas = corpo_json()['linhas'] ?? null;
    if (!is_array($linhas) || !$linhas) {
        json(['erro' => 'A planilha está vazia (a primeira linha deve ter os títulos das colunas).']);
    }
    if (count($linhas) > IMPORTACAO_MAX_LINHAS) {
        json(['erro' => 'A planilha tem ' . count($linhas) . ' linhas; o máximo por vez é ' . IMPORTACAO_MAX_LINHAS . '.']);
    }
    $criarSetores = (corpo_json()['criarSetores'] ?? false) === true;
    $confirmar = (corpo_json()['confirmar'] ?? false) === true;

    $chave = fn (string $t) => (string) preg_replace('/[^a-z0-9]/', '', normalizar($t));
    $conhecidos = [];
    foreach (consultar('SELECT id, nome FROM setores') as $s) {
        $conhecidos[$chave($s['nome'])] = $s['nome'];
    }
    // "T.I" e "TI" são o setor Tecnologia da Informação.
    if (isset($conhecidos['tecnologiadainformacao'])) {
        $conhecidos['ti'] = $conhecidos['tecnologiadainformacao'];
    }
    $usuarios = consultar('SELECT username, nome FROM users WHERE anonymized_at IS NULL');
    $usados = array_flip(array_column(consultar('SELECT username FROM users'), 'username'));
    $porNomeExistente = [];
    foreach ($usuarios as $u) {
        $porNomeExistente[chave_do_nome((string) $u['nome'])] = $u['username'];
    }

    $criar = $pulados = $problemas = [];
    $novos = [];
    $ignoradas = 0;
    foreach (array_values($linhas) as $i => $l) {
        $linha = $i + 2;
        $l = is_array($l) ? array_map(fn ($x) => is_scalar($x) ? trim((string) $x) : '', $l) : [];
        $nome = para_titulo($l['nome'] ?? '');
        $erro = function (string $m) use (&$problemas, $linha, &$nome) {
            $problemas[] = ['linha' => $linha, 'nome' => $nome, 'mensagem' => $m];
        };
        if ($nome === '') {
            if (($l['usuario'] ?? '') === '') {
                $ignoradas++;
                continue;
            }
            $erro('sem nome');
            continue;
        }
        // Quem já tem conta (mesmo nome) é pulado.
        if (isset($porNomeExistente[chave_do_nome($nome)])) {
            $pulados[] = ['linha' => $linha, 'nome' => $nome, 'username' => $porNomeExistente[chave_do_nome($nome)]];
            continue;
        }
        // O usuário é sempre primeiro.último nome; se já é de outra pessoa, ganha um número.
        $username = usuario_do_nome($nome);
        if ($username === '') {
            $erro('não consegui montar o usuário a partir do nome');
            continue;
        }
        $base = $username;
        for ($k = 2; isset($usados[$username]); $k++) {
            $username = $base . $k;
        }
        $setorOriginal = $l['setor'] ?? '';
        $role = 'FUNCIONARIO';
        $setor = $setorOriginal;
        if ($setor !== '') {
            if (isset($conhecidos[$chave($setor)])) {
                $setor = $conhecidos[$chave($setor)];
            } else {
                $setor = para_titulo($setor);
                if (!$criarSetores) {
                    $erro("o setor \"$setor\" não existe (marque \"criar setores\" ou corrija o nome)");
                    continue;
                }
                $novos[$chave($setor)] = $setor;
                $conhecidos[$chave($setor)] = $setor;
            }
        }
        $cargo = para_titulo($l['cargo'] ?? '');
        if (mb_strlen($nome) < 3 || mb_strlen($nome) > 120) {
            $erro('Informe o nome completo');
            continue;
        }
        if (!preg_match('/^[a-z0-9._-]{3,64}$/', $username)) {
            $erro('Use de 3 a 64 caracteres: letras minúsculas, números, . _ ou -');
            continue;
        }
        if (mb_strlen($cargo) > 80) {
            $erro('Use no máximo 80 caracteres');
            continue;
        }
        $usados[$username] = true;
        $criar[] = compact('linha', 'nome', 'username', 'role', 'setor', 'cargo');
    }

    $plano = [
        'total' => count($linhas),
        'criar' => array_map(fn ($x) => [
            'linha' => $x['linha'], 'nome' => $x['nome'], 'username' => $x['username'],
            'role' => $x['role'], 'setor' => $x['setor'],
        ], $criar),
        'pulados' => $pulados,
        'problemas' => $problemas,
        'setoresNovos' => array_values($novos),
        'ignoradas' => $ignoradas,
    ];
    // Só cria quando está tudo certo: uma planilha com erro volta para o admin corrigir, sem criar metade.
    if (!$confirmar || $problemas || !$criar) {
        json(['plano' => $plano]);
    }

    $porNome = [];
    foreach (consultar('SELECT id, nome FROM setores') as $s) {
        $porNome[$chave($s['nome'])] = $s['id'];
    }
    $credenciais = [];
    db()->beginTransaction();
    try {
        foreach ($novos as $k => $nomeSetor) {
            $sid = uuid7();
            executar('INSERT INTO setores (id, nome) VALUES (?, ?)', [$sid, $nomeSetor]);
            $porNome[$k] = $sid;
        }
        foreach ($criar as $u) {
            $senha = gerar_senha_temporaria();
            $id = uuid7();
            executar(
                'INSERT INTO users (id, nome, username, role, setor_id, cargo, password_hash, must_change_password, updated_at)
                 VALUES (?, ?, ?, ?::role, ?, ?, ?, true, now())',
                [
                    $id, $u['nome'], $u['username'],
                    $u['role'], $u['setor'] !== '' ? ($porNome[$chave($u['setor'])] ?? null) : null,
                    $u['cargo'] === '' ? null : $u['cargo'], hash_senha($senha),
                ],
            );
            auditar($user['id'], 'CRIAR', 'Usuário', $id, null, [
                'nome' => $u['nome'], 'username' => $u['username'], 'role' => $u['role'], 'origem' => 'planilha',
            ]);
            $credenciais[] = ['username' => $u['username'], 'nome' => $u['nome'], 'perfil' => $u['role'], 'senha' => $senha];
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        if (eh_unico($e)) {
            json(['erro' => 'Algum usuário ou e-mail da planilha já existe. Confira de novo a planilha.']);
        }
        throw $e;
    }
    json(['plano' => $plano, 'credenciais' => $credenciais]);
}
