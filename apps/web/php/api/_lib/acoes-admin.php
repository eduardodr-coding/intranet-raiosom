<?php
/**
 * Ações do painel. Mesmas regras de apps/web/src/lib/actions/admin.ts: (1) sessão e PERMISSÃO
 * conferidas aqui, (2) formulário validado de novo, (3) grava e (4) registra na auditoria.
 * Erros de formulário voltam como {erros: {campo: mensagem}}, erros gerais como {erro}.
 */
declare(strict_types=1);

function id_param(): ?string
{
    $id = param('id');
    if ($id === null || $id === '') {
        return null;
    }
    if (!eh_uuid($id)) {
        json(['erro' => 'Registro não encontrado.']);
    }
    return $id;
}

function exigir_id(): string
{
    return id_param() ?? json(['erro' => 'Registro não encontrado.']);
}

function proxima_ordem(string $tabela): int
{
    return (int) (uma("SELECT COALESCE(MAX(ordem), 0) + 1 AS n FROM $tabela")['n'] ?? 1);
}

function c(): array
{
    return compartilhado();
}

// ---------------------------------------------------------------------------------------------
// Convênios
// ---------------------------------------------------------------------------------------------

function salvar_convenio()
{
    $user = exigir('directory:write');
    $id = id_param();
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 2, 120, 'Informe o nome do convênio');
    $status = $v->enum('status', campo('status'), c()['convenioStatus']);
    $link = $v->opcional('linkAutorizacao', campo('linkAutorizacao'), 500);
    if ($link !== null && !preg_match('#^https?://\S+$#i', $link)) {
        $v->erroPublico('linkAutorizacao', 'Use um endereço completo começando com http:// ou https://');
    }
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM convenios WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Convênio não encontrado.']);
    }
    $logo = trocar_imagem('convenio', 'logo');
    if (isset($logo['erro'])) {
        json(['erros' => ['logo' => $logo['erro']]]);
    }
    $trocaLogo = array_key_exists('chave', $logo);
    try {
        if ($id) {
            executar(
                'UPDATE convenios SET nome = ?, status = ?::convenio_status, link_autorizacao = ?,
                        updated_by = ?, updated_at = now()' . ($trocaLogo ? ', logo_key = ?' : '') . ' WHERE id = ?',
                array_merge([$nome, $status, $link, $user['id']], $trocaLogo ? [$logo['chave']] : [], [$id]),
            );
        } else {
            $id = uuid7();
            executar(
                'INSERT INTO convenios (id, nome, status, link_autorizacao, updated_by, logo_key, updated_at)
                 VALUES (?, ?, ?::convenio_status, ?, ?, ?, now())',
                [$id, $nome, $status, $link, $user['id'], $logo['chave'] ?? null],
            );
        }
    } catch (Throwable $e) {
        if (!empty($logo['chave'])) {
            remover_arquivo($logo['chave']);
        }
        if (eh_unico($e)) {
            json(['erros' => ['nome' => 'Já existe um convênio com esse nome.']]);
        }
        throw $e;
    }
    if ($antes && $trocaLogo) {
        remover_arquivo($antes['logo_key']);
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Convênio', $id,
        $antes ? ['nome' => $antes['nome'], 'status' => $antes['status']] : null,
        ['nome' => $nome, 'status' => $status]);
    json(['ok' => "Convênio \"$nome\" salvo."]);
}

function excluir_convenio()
{
    $user = exigir('directory:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM convenios WHERE id = ?', [$id]) ?? json(['erro' => 'Convênio não encontrado.']);
    executar('DELETE FROM convenios WHERE id = ?', [$id]);
    remover_arquivo($antes['logo_key']);
    auditar($user['id'], 'EXCLUIR', 'Convênio', $id, ['nome' => $antes['nome'], 'status' => $antes['status']]);
    json(['ok' => "Convênio \"{$antes['nome']}\" excluído."]);
}

// ---------------------------------------------------------------------------------------------
// Médicos
// ---------------------------------------------------------------------------------------------

function salvar_medico()
{
    $user = exigir('directory:write');
    $id = id_param();
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 3, 120, 'Informe o nome do médico');
    $conselho = $v->enum('conselho', campo('conselho'), ['CRM', 'CRO'], 'Escolha CRM ou CRO');
    $crm = $v->texto('crm', campo('crm'), 1, 30, 'Informe o número do conselho');
    $esp = $v->texto('especialidade', campo('especialidade'), 2, 80, 'Informe a especialidade');
    $unidades = $v->lista('unidades', campos('unidades'), c()['unidades'], 'Escolha ao menos uma unidade');
    $ativo = marcado('ativo');
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM medicos WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Médico não encontrado.']);
    }
    $foto = trocar_imagem('medico', 'foto');
    if (isset($foto['erro'])) {
        json(['erros' => ['foto' => $foto['erro']]]);
    }
    $trocaFoto = array_key_exists('chave', $foto);
    $arrU = '{' . implode(',', $unidades) . '}';
    if ($id) {
        executar(
            'UPDATE medicos SET nome = ?, conselho = ?, crm = ?, especialidade = ?, unidades = ?::unidade[],
                    ativo = ?, updated_at = now()' . ($trocaFoto ? ', foto_key = ?' : '') . ' WHERE id = ?',
            array_merge([$nome, $conselho, $crm, $esp, $arrU, $ativo ? 'true' : 'false'], $trocaFoto ? [$foto['chave']] : [], [$id]),
        );
        if ($trocaFoto) {
            remover_arquivo($antes['foto_key']);
        }
    } else {
        $id = uuid7();
        executar(
            'INSERT INTO medicos (id, nome, conselho, crm, especialidade, unidades, dias_atendimento, ativo, foto_key, updated_at)
             VALUES (?, ?, ?, ?, ?, ?::unidade[], \'{}\', ?, ?, now())',
            [$id, $nome, $conselho, $crm, $esp, $arrU, $ativo ? 'true' : 'false', $foto['chave'] ?? null],
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Médico', $id,
        $antes ? ['nome' => $antes['nome'], 'crm' => $antes['crm'], 'ativo' => (bool) $antes['ativo']] : null,
        ['nome' => $nome, 'crm' => $crm, 'ativo' => $ativo]);
    json(['ok' => "Médico \"$nome\" salvo."]);
}

function excluir_medico()
{
    $user = exigir('directory:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM medicos WHERE id = ?', [$id]) ?? json(['erro' => 'Médico não encontrado.']);
    executar('DELETE FROM medicos WHERE id = ?', [$id]);
    remover_arquivo($antes['foto_key']);
    auditar($user['id'], 'EXCLUIR', 'Médico', $id, ['nome' => $antes['nome'], 'crm' => $antes['crm']]);
    json(['ok' => "Médico \"{$antes['nome']}\" excluído."]);
}

// ---------------------------------------------------------------------------------------------
// CIPA e Brigadistas
// ---------------------------------------------------------------------------------------------

function salvar_equipe_membro()
{
    $user = exigir('equipe:write');
    $id = id_param();
    $equipe = strtoupper((string) campo('equipe'));
    if (!in_array($equipe, ['CIPA', 'BRIGADA'], true)) {
        json(['erro' => 'Equipe inválida.']);
    }
    $rotulo = $equipe === 'CIPA' ? 'CIPA' : 'Brigadistas';
    $v = new Validador();
    $nome = $v->texto('nome', campo('nome'), 3, 120, 'Informe o nome');
    $funcao = $v->texto('funcao', campo('funcao'), 2, 80, 'Informe a função na equipe');
    $setor = $v->opcional('setor', campo('setor'), 80);
    $ativo = marcado('ativo');
    $v->responderSeFalhou();

    // Conta da intranet associada (opcional): o nome passa a ser o do cadastro da pessoa.
    $userId = trim((string) campo('userId'));
    if ($userId !== '') {
        $conta = eh_uuid($userId)
            ? uma("SELECT id, nome FROM users WHERE id = ? AND status = 'active' AND anonymized_at IS NULL", [$userId])
            : null;
        if (!$conta) {
            json(['erros' => ['userId' => 'Escolha uma pessoa da lista.']]);
        }
        $repetida = uma('SELECT id FROM equipe_membros WHERE equipe = ? AND user_id = ? AND id IS DISTINCT FROM ?', [$equipe, $userId, $id]);
        if ($repetida) {
            json(['erros' => ['userId' => 'Essa pessoa já está nesta equipe.']]);
        }
        $nome = $conta['nome'];
    } else {
        $userId = null;
    }

    $antes = $id ? uma('SELECT * FROM equipe_membros WHERE id = ? AND equipe = ?', [$id, $equipe]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Pessoa não encontrada.']);
    }
    $foto = trocar_imagem('equipe', 'foto');
    if (isset($foto['erro'])) {
        json(['erros' => ['foto' => $foto['erro']]]);
    }
    $trocaFoto = array_key_exists('chave', $foto);
    if ($id) {
        executar(
            'UPDATE equipe_membros SET nome = ?, funcao = ?, setor = ?, ativo = ?, user_id = ?, updated_at = now()'
                . ($trocaFoto ? ', foto_key = ?' : '') . ' WHERE id = ?',
            array_merge([$nome, $funcao, $setor, $ativo ? 'true' : 'false', $userId], $trocaFoto ? [$foto['chave']] : [], [$id]),
        );
        if ($trocaFoto) {
            remover_arquivo($antes['foto_key']);
        }
    } else {
        $id = uuid7();
        executar(
            'INSERT INTO equipe_membros (id, equipe, nome, funcao, setor, ativo, foto_key, user_id, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, now())',
            [$id, $equipe, $nome, $funcao, $setor, $ativo ? 'true' : 'false', $foto['chave'] ?? null, $userId],
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', $rotulo, $id,
        $antes ? ['nome' => $antes['nome'], 'funcao' => $antes['funcao'], 'ativo' => (bool) $antes['ativo']] : null,
        ['nome' => $nome, 'funcao' => $funcao, 'ativo' => $ativo]);
    json(['ok' => "\"$nome\" salvo(a)."]);
}

function excluir_equipe_membro()
{
    $user = exigir('equipe:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM equipe_membros WHERE id = ?', [$id]) ?? json(['erro' => 'Pessoa não encontrada.']);
    executar('DELETE FROM equipe_membros WHERE id = ?', [$id]);
    remover_arquivo($antes['foto_key']);
    auditar($user['id'], 'EXCLUIR', $antes['equipe'] === 'CIPA' ? 'CIPA' : 'Brigadistas', $id, ['nome' => $antes['nome'], 'funcao' => $antes['funcao']]);
    json(['ok' => "\"{$antes['nome']}\" removido(a)."]);
}

// ---------------------------------------------------------------------------------------------
// Ramais
// ---------------------------------------------------------------------------------------------

function salvar_ramal()
{
    $user = exigir('directory:write');
    $id = id_param();
    $v = new Validador();
    $descricao = $v->texto('descricao', campo('descricao'), 2, 120, 'Informe a descrição do ramal');
    $numero = $v->regex('numero', campo('numero'), '/^(\d\+)?\d{2,6}$/', 'Use de 2 a 6 dígitos (ex.: 131 ou 0+4001)');
    $local = $v->opcional('local', campo('local'), 40);
    $unidade = $v->enum('unidade', campo('unidade') ?: null, c()['unidades'], 'Escolha a unidade');
    $setorId = $v->uuidOpcional('setorId', campo('setorId'));
    $destaque = marcado('destaque');
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM ramais WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Ramal não encontrado.']);
    }
    $repetido = uma(
        'SELECT descricao FROM ramais WHERE numero = ? AND unidade = ?::unidade' . ($id ? ' AND id <> ?' : ''),
        $id ? [$numero, $unidade, $id] : [$numero, $unidade],
    );
    if ($repetido) {
        json(['erros' => ['numero' => "O ramal $numero já é de “{$repetido['descricao']}” nesta unidade."]]);
    }
    $setor = $setorId ? uma('SELECT id FROM setores WHERE id = ?', [$setorId]) : null;
    $ordem = $antes ? (int) $antes['ordem'] : proxima_ordem('ramais');
    try {
        if ($id) {
            executar(
                'UPDATE ramais SET descricao = ?, numero = ?, local = ?, unidade = ?::unidade, setor_id = ?, destaque = ?, ordem = ? WHERE id = ?',
                [$descricao, $numero, $local, $unidade, $setor['id'] ?? null, $destaque ? 'true' : 'false', $ordem, $id],
            );
        } else {
            $id = uuid7();
            executar(
                'INSERT INTO ramais (id, descricao, numero, local, unidade, setor_id, destaque, ordem)
                 VALUES (?, ?, ?, ?, ?::unidade, ?, ?, ?)',
                [$id, $descricao, $numero, $local, $unidade, $setor['id'] ?? null, $destaque ? 'true' : 'false', $ordem],
            );
        }
    } catch (Throwable $e) {
        if (eh_unico($e)) {
            json(['erros' => ['numero' => 'Este número já existe nesta unidade.']]);
        }
        throw $e;
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Ramal', $id,
        $antes ? ['descricao' => $antes['descricao'], 'numero' => $antes['numero']] : null,
        ['descricao' => $descricao, 'numero' => $numero]);
    json(['ok' => "Ramal $numero salvo."]);
}

function excluir_ramal()
{
    $user = exigir('directory:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM ramais WHERE id = ?', [$id]) ?? json(['erro' => 'Ramal não encontrado.']);
    executar('DELETE FROM ramais WHERE id = ?', [$id]);
    auditar($user['id'], 'EXCLUIR', 'Ramal', $id, ['descricao' => $antes['descricao'], 'numero' => $antes['numero']]);
    json(['ok' => "Ramal {$antes['numero']} excluído."]);
}

// ---------------------------------------------------------------------------------------------
// Celulares internos
// ---------------------------------------------------------------------------------------------

function salvar_celular()
{
    // A gestão cuida de todos os telefones; cada pessoa cuida só dos seus (dono_id = ela).
    $user = exigir('contato:own');
    $gestao = pode($user['role'], 'directory:write');
    $id = id_param();
    $v = new Validador();
    $descricao = $v->texto('descricao', campo('descricao'), 2, 80, 'Informe a descrição do celular');
    $numero = $v->regex('numero', campo('numero'), TELEFONE, 'Telefone inválido');
    $u = campo('unidade');
    $unidade = ($u === null || $u === '') ? null : $v->enum('unidade', $u, c()['unidades']);
    $destaque = marcado('destaque');
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM celulares_internos WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Celular não encontrado.']);
    }
    if ($antes && !$gestao && $antes['dono_id'] !== $user['id']) {
        negado();
    }
    if (!$gestao) {
        // O card da home é da gestão: telefone de pessoa não entra nele.
        $destaque = $antes ? (bool) $antes['destaque'] : false;
    }
    $ordem = $antes ? (int) $antes['ordem'] : proxima_ordem('celulares_internos');
    if ($id) {
        executar(
            'UPDATE celulares_internos SET descricao = ?, numero = ?, unidade = ?::unidade, destaque = ?, ordem = ? WHERE id = ?',
            [$descricao, $numero, $unidade, $destaque ? 'true' : 'false', $ordem, $id],
        );
    } else {
        $id = uuid7();
        // Pela página "Meus contatos" (ou sem perfil de gestão) o telefone fica no nome da pessoa.
        $dono = (!$gestao || campo('proprio') === '1') ? $user['id'] : null;
        executar(
            'INSERT INTO celulares_internos (id, descricao, numero, unidade, destaque, ordem, dono_id) VALUES (?, ?, ?, ?::unidade, ?, ?, ?)',
            [$id, $descricao, $numero, $unidade, $destaque ? 'true' : 'false', $ordem, $dono],
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Celular', $id,
        $antes ? ['descricao' => $antes['descricao'], 'numero' => $antes['numero']] : null,
        ['descricao' => $descricao, 'numero' => $numero]);
    json(['ok' => "Celular \"$descricao\" salvo."]);
}

function excluir_celular()
{
    $user = exigir('contato:own');
    $id = exigir_id();
    $antes = uma('SELECT * FROM celulares_internos WHERE id = ?', [$id]) ?? json(['erro' => 'Celular não encontrado.']);
    if (!pode($user['role'], 'directory:write') && $antes['dono_id'] !== $user['id']) {
        negado();
    }
    executar('DELETE FROM celulares_internos WHERE id = ?', [$id]);
    auditar($user['id'], 'EXCLUIR', 'Celular', $id, ['descricao' => $antes['descricao'], 'numero' => $antes['numero']]);
    json(['ok' => "Celular \"{$antes['descricao']}\" excluído."]);
}

// ---------------------------------------------------------------------------------------------
// Sobreaviso
// ---------------------------------------------------------------------------------------------

function salvar_sobreaviso()
{
    // A gestão monta a escala de qualquer pessoa; cada pessoa cuida só do próprio sobreaviso.
    $user = exigir('contato:own');
    $gestao = pode($user['role'], 'directory:write');
    $id = id_param();
    $v = new Validador();
    $userId = $gestao
        ? $v->uuidOpcional('userId', campo('userId'), 'Escolha a pessoa')
        : $user['id'];
    if ($userId === null) {
        $v->erros['userId'] ??= 'Escolha a pessoa';
    }
    $rotulo = $v->opcional('rotulo', campo('rotulo'), 60);
    $telefone = $v->regex('telefone', campo('telefone'), TELEFONE, 'Telefone inválido');
    $inicio = $v->dataHora('inicio', campo('inicio'), 'Informe o início');
    $fim = $v->dataHora('fim', campo('fim'), 'Informe o fim');
    if ($inicio && $fim && $fim <= $inicio) {
        $v->erros['fim'] ??= 'O fim precisa ser depois do início';
    }
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM sobreaviso WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Período não encontrado.']);
    }
    if ($antes && !$gestao && $antes['user_id'] !== $user['id']) {
        negado();
    }
    $pessoa = uma("SELECT nome FROM users WHERE id = ? AND status = 'active'", [$userId]);
    if (!$pessoa) {
        json(['erros' => ['userId' => 'Escolha uma pessoa ativa.']]);
    }
    // A escala não admite dois períodos ao mesmo tempo (encostar é permitido).
    $conflito = uma(
        'SELECT u.nome FROM sobreaviso s JOIN users u ON u.id = s.user_id
          WHERE s.inicio < ?::timestamptz AND ?::timestamptz < s.fim' . ($id ? ' AND s.id <> ?' : '') . '
          ORDER BY s.inicio LIMIT 1',
        array_merge([pg_data($fim), pg_data($inicio)], $id ? [$id] : []),
    );
    if ($conflito) {
        json(['erros' => ['inicio' => "Cruza com o período de {$conflito['nome']}."]]);
    }
    if ($id) {
        executar(
            'UPDATE sobreaviso SET user_id = ?, rotulo = ?, telefone = ?, inicio = ?::timestamptz, fim = ?::timestamptz WHERE id = ?',
            [$userId, $rotulo, $telefone, pg_data($inicio), pg_data($fim), $id],
        );
    } else {
        $id = uuid7();
        executar(
            'INSERT INTO sobreaviso (id, user_id, rotulo, telefone, inicio, fim) VALUES (?, ?, ?, ?, ?::timestamptz, ?::timestamptz)',
            [$id, $userId, $rotulo, $telefone, pg_data($inicio), pg_data($fim)],
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Sobreaviso', $id, null, [
        'nome' => $pessoa['nome'],
        'inicio' => $inicio->format('Y-m-d\TH:i:s.v\Z'),
        'fim' => $fim->format('Y-m-d\TH:i:s.v\Z'),
    ]);
    json(['ok' => "Sobreaviso de {$pessoa['nome']} salvo."]);
}

function excluir_sobreaviso()
{
    $user = exigir('contato:own');
    $id = exigir_id();
    $antes = uma('SELECT s.*, u.nome FROM sobreaviso s JOIN users u ON u.id = s.user_id WHERE s.id = ?', [$id])
        ?? json(['erro' => 'Período não encontrado.']);
    if (!pode($user['role'], 'directory:write') && $antes['user_id'] !== $user['id']) {
        negado();
    }
    executar('DELETE FROM sobreaviso WHERE id = ?', [$id]);
    auditar($user['id'], 'EXCLUIR', 'Sobreaviso', $id, [
        'nome' => $antes['nome'],
        'inicio' => iso($antes['inicio']),
        'fim' => iso($antes['fim']),
    ]);
    json(['ok' => 'Período de sobreaviso excluído.']);
}

// ---------------------------------------------------------------------------------------------
// Serviços (endereços dos sistemas): Supervisor e Admin
// ---------------------------------------------------------------------------------------------

function salvar_servico()
{
    $user = exigir('links:write');
    $chave = param('chave') ?? '';
    if (!in_array($chave, c()['linkChaves'], true)) {
        json(['erro' => 'Sistema não encontrado.']);
    }
    $atual = uma('SELECT * FROM external_links WHERE chave = ?', [$chave]) ?? json(['erro' => 'Sistema não encontrado.']);
    $v = new Validador();
    $titulo = $v->texto('titulo', campo('titulo'), 2, 60);
    $descricao = $v->opcional('descricao', campo('descricao'), 200);
    $url = trim((string) campo('url'));
    if ($url !== '' && (!preg_match('#^https?://[^\s/$.?\#][^\s]*$#i', $url) || !filter_var($url, FILTER_VALIDATE_URL))) {
        $v->erros['url'] = 'Use um endereço completo começando com http:// ou https://';
    }
    $v->responderSeFalhou();
    executar('UPDATE external_links SET titulo = ?, descricao = ?, url = ? WHERE chave = ?', [$titulo, $descricao, $url, $chave]);
    auditar($user['id'], 'EDITAR', 'Serviço', $chave,
        ['titulo' => $atual['titulo'], 'url' => $atual['url']],
        ['titulo' => $titulo, 'url' => $url]);
    json(['ok' => "$titulo salvo."]);
}

// ---------------------------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------------------------

function salvar_evento()
{
    $user = exigir('directory:write');
    $id = id_param();
    $v = new Validador();
    $titulo = $v->texto('titulo', campo('titulo'), 3, 120, 'Informe o título do evento');
    $local = $v->opcional('local', campo('local'), 80);
    $quando = $v->dataHora('dataHora', campo('dataHora'), 'Informe a data e a hora');
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM eventos WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Evento não encontrado.']);
    }
    if ($id) {
        executar('UPDATE eventos SET titulo = ?, local = ?, data_hora = ?::timestamptz WHERE id = ?', [$titulo, $local, pg_data($quando), $id]);
    } else {
        $id = uuid7();
        executar(
            'INSERT INTO eventos (id, titulo, local, data_hora, created_by) VALUES (?, ?, ?, ?::timestamptz, ?)',
            [$id, $titulo, $local, pg_data($quando), $user['id']],
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Evento', $id,
        $antes ? ['titulo' => $antes['titulo'], 'dataHora' => iso($antes['data_hora'])] : null,
        ['titulo' => $titulo, 'dataHora' => $quando->format('Y-m-d\TH:i:s.v\Z')]);
    json(['ok' => "Evento \"$titulo\" salvo."]);
}

function excluir_evento()
{
    $user = exigir('directory:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM eventos WHERE id = ?', [$id]) ?? json(['erro' => 'Evento não encontrado.']);
    executar('DELETE FROM eventos WHERE id = ?', [$id]);
    auditar($user['id'], 'EXCLUIR', 'Evento', $id, ['titulo' => $antes['titulo'], 'dataHora' => iso($antes['data_hora'])]);
    json(['ok' => "Evento \"{$antes['titulo']}\" excluído."]);
}

// ---------------------------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------------------------

function salvar_banner()
{
    $user = exigir('banner:write');
    $id = id_param();
    $v = new Validador();
    $titulo = $v->texto('titulo', campo('titulo'), 3, 90, 'Informe o título do banner');
    $subtitulo = $v->opcional('subtitulo', campo('subtitulo'), 160);
    $rotulo = $v->opcional('rotulo', campo('rotulo'), 24);
    $cta = $v->opcional('ctaTexto', campo('ctaTexto'), 30);
    $v->opcional('imagemAlt', campo('imagemAlt'), 160);
    $link = trim((string) campo('link'));
    if ($link !== '' && !caminho_interno($link) && !preg_match('#^https?://#', $link)) {
        $v->erros['link'] = 'Link inválido: use uma rota da intranet (/convenios) ou um endereço http(s)';
    }
    $ativo = marcado('ativo');
    $expira = fim_do_dia_brasilia((string) campo('expiraEm'));
    $maxDias = (int) c()['limites']['BANNER_MAX_TTL_DAYS'];
    if (!$expira) {
        $v->erros['expiresAt'] ??= 'Campo obrigatório';
    } else {
        $agora = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        $limite = fim_do_dia_brasilia((new DateTimeImmutable("+$maxDias days", new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d'));
        if ($expira <= $agora) {
            $v->erros['expiresAt'] ??= 'A data de expiração precisa ser no futuro';
        } elseif ($expira > $limite) {
            $v->erros['expiresAt'] ??= "A publicação pode ficar visível por no máximo $maxDias dias";
        }
    }
    $v->responderSeFalhou();

    $antes = $id ? uma('SELECT * FROM banners WHERE id = ?', [$id]) : null;
    if ($id && !$antes) {
        json(['erro' => 'Banner não encontrado.']);
    }
    $imagem = trocar_imagem('banner', 'imagem');
    if (isset($imagem['erro'])) {
        json(['erros' => ['imagem' => $imagem['erro']]]);
    }
    $semImagem = (array_key_exists('chave', $imagem) && $imagem['chave'] === null)
        || (!array_key_exists('chave', $imagem) && !($antes['imagem_key'] ?? null));
    if ($semImagem) {
        json(['erros' => ['imagem' => 'Escolha a imagem do banner.']]);
    }
    $novaImagem = $imagem['chave'] ?? null;
    $ordem = $antes ? (int) $antes['ordem'] : proxima_ordem('banners');
    $dados = [$titulo, $subtitulo, $rotulo, $cta, $link === '' ? null : $link, $ativo ? 'true' : 'false', pg_data($expira), $ordem];
    if ($id) {
        executar(
            'UPDATE banners SET titulo = ?, subtitulo = ?, rotulo = ?, cta_texto = ?, link = ?, ativo = ?, expires_at = ?::timestamptz,
                    ordem = ?, updated_at = now()' . ($novaImagem ? ', imagem_key = ?' : '') . ' WHERE id = ?',
            array_merge($dados, $novaImagem ? [$novaImagem] : [], [$id]),
        );
        if ($novaImagem) {
            remover_arquivo($antes['imagem_key']);
        }
    } else {
        $id = uuid7();
        executar(
            'INSERT INTO banners (id, titulo, subtitulo, rotulo, cta_texto, link, ativo, expires_at, ordem, imagem_key, created_by, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?::timestamptz, ?, ?, ?, now())',
            array_merge([$id], $dados, [$novaImagem, $user['id']]),
        );
    }
    auditar($user['id'], $antes ? 'EDITAR' : 'CRIAR', 'Banner', $id,
        $antes ? ['titulo' => $antes['titulo'], 'ativo' => (bool) $antes['ativo']] : null,
        ['titulo' => $titulo, 'ativo' => $ativo, 'expiresAt' => $expira->format('Y-m-d\TH:i:s.v\Z')]);
    json(['ok' => "Banner \"$titulo\" salvo."]);
}

function excluir_banner()
{
    $user = exigir('banner:write');
    $id = exigir_id();
    $antes = uma('SELECT * FROM banners WHERE id = ?', [$id]) ?? json(['erro' => 'Banner não encontrado.']);
    executar('DELETE FROM banners WHERE id = ?', [$id]);
    remover_arquivo($antes['imagem_key']);
    auditar($user['id'], 'EXCLUIR', 'Banner', $id, ['titulo' => $antes['titulo']]);
    json(['ok' => "Banner \"{$antes['titulo']}\" excluído."]);
}

// ---------------------------------------------------------------------------------------------
// Usuários (só Admin)
// ---------------------------------------------------------------------------------------------

function admins_ativos(): int
{
    return (int) uma("SELECT count(*) AS n FROM users WHERE role = 'ADMIN' AND status = 'active'")['n'];
}

/** Campos comuns de criar/editar usuário. */
function validar_dados_usuario(Validador $v): array
{
    return [
        'nome' => $v->texto('nome', campo('nome'), 3, 120, 'Informe o nome completo'),
        'email' => $v->emailOpcional('email', campo('email')),
        'setorId' => $v->uuidOpcional('setorId', campo('setorId')),
        'cargo' => $v->opcional('cargo', campo('cargo'), 80),
        'telefoneInterno' => $v->opcional('telefoneInterno', campo('telefoneInterno'), 30),
    ];
}

function criar_usuario()
{
    $user = exigir('user:create');
    $v = new Validador();
    $d = validar_dados_usuario($v);
    $username = $v->regex('username', mb_strtolower(trim((string) campo('username'))), '/^[a-z0-9._-]{3,64}$/', 'Use de 3 a 64 caracteres: letras minúsculas, números, . _ ou -');
    $role = $v->enum('role', campo('role'), c()['roles']);
    $v->responderSeFalhou();
    if ($d['setorId'] && !uma('SELECT id FROM setores WHERE id = ?', [$d['setorId']])) {
        json(['erros' => ['setorId' => 'Escolha uma das opções da lista']]);
    }
    $senha = gerar_senha_temporaria();
    $id = uuid7();
    try {
        executar(
            'INSERT INTO users (id, nome, username, email, role, setor_id, cargo, telefone_interno, password_hash, must_change_password, updated_at)
             VALUES (?, ?, ?, ?, ?::role, ?, ?, ?, ?, true, now())',
            [$id, $d['nome'], $username, $d['email'], $role, $d['setorId'], $d['cargo'], $d['telefoneInterno'], hash_senha($senha)],
        );
    } catch (Throwable $e) {
        if (eh_unico($e)) {
            json(['erros' => ['username' => 'Esse usuário (ou e-mail) já existe.']]);
        }
        throw $e;
    }
    auditar($user['id'], 'CRIAR', 'Usuário', $id, null, ['nome' => $d['nome'], 'username' => $username, 'role' => $role]);
    json(['ok' => "Usuário {$d['nome']} criado.", 'senhaTemporaria' => $senha, 'nomeUsuario' => $d['nome']]);
}

function editar_usuario()
{
    $user = exigir('user:update');
    $id = exigir_id();
    $v = new Validador();
    $d = validar_dados_usuario($v);
    $novoPerfil = campo('role');
    if ($novoPerfil !== null && $novoPerfil !== '') {
        $v->enum('role', $novoPerfil, c()['roles']);
    } else {
        $novoPerfil = null;
    }
    $v->responderSeFalhou();

    $antes = uma('SELECT * FROM users WHERE id = ?', [$id]) ?? json(['erro' => 'Usuário não encontrado.']);
    $mudouPerfil = $novoPerfil !== null && $novoPerfil !== $antes['role'];
    if ($mudouPerfil) {
        if (!pode($user['role'], 'user:role:change')) {
            negado();
        }
        if ($id === $user['id']) {
            json(['erro' => 'Você não pode trocar o próprio perfil.']);
        }
        if ($antes['role'] === 'ADMIN' && $antes['status'] === 'active' && admins_ativos() <= 1) {
            json(['erro' => 'Este é o único administrador ativo. Crie outro antes de rebaixá-lo.']);
        }
    }
    if ($d['setorId'] && !uma('SELECT id FROM setores WHERE id = ?', [$d['setorId']])) {
        json(['erros' => ['setorId' => 'Escolha uma das opções da lista']]);
    }
    try {
        executar(
            'UPDATE users SET nome = ?, email = ?, setor_id = ?, cargo = ?, telefone_interno = ?, role = ?::role, updated_at = now() WHERE id = ?',
            [$d['nome'], $d['email'], $d['setorId'], $d['cargo'], $d['telefoneInterno'], $mudouPerfil ? $novoPerfil : $antes['role'], $id],
        );
    } catch (Throwable $e) {
        if (eh_unico($e)) {
            json(['erros' => ['email' => 'Esse e-mail já está em uso.']]);
        }
        throw $e;
    }
    // O perfil mudou: a sessão aberta da pessoa não pode continuar valendo com o perfil antigo.
    if ($mudouPerfil) {
        revogar_sessoes($id);
    }
    auditar($user['id'], $mudouPerfil ? 'TROCAR_PERFIL' : 'EDITAR', 'Usuário', $id,
        ['nome' => $antes['nome'], 'role' => $antes['role']],
        ['nome' => $d['nome'], 'role' => $mudouPerfil ? $novoPerfil : $antes['role']]);
    json(['ok' => "{$d['nome']} salvo."]);
}

function resetar_senha_usuario()
{
    $user = exigir('user:password:reset');
    $id = exigir_id();
    if ($id === $user['id']) {
        json(['erro' => 'Para trocar a sua senha use o seu perfil.']);
    }
    $alvo = uma('SELECT * FROM users WHERE id = ?', [$id]) ?? json(['erro' => 'Usuário não encontrado.']);
    if ($alvo['status'] !== 'active') {
        json(['erro' => 'Reative o usuário antes de resetar a senha.']);
    }
    $senha = gerar_senha_temporaria();
    executar(
        'UPDATE users SET password_hash = ?, must_change_password = true, updated_at = now() WHERE id = ?',
        [hash_senha($senha), $id],
    );
    revogar_sessoes($id);
    auditar($user['id'], 'RESETAR_SENHA', 'Usuário', $id, null, ['nome' => $alvo['nome']]);
    json(['ok' => "Senha de {$alvo['nome']} resetada.", 'senhaTemporaria' => $senha, 'nomeUsuario' => $alvo['nome']]);
}

/**
 * Apaga a pessoa depois de desligada. Quem nunca usou o sistema (nada na auditoria) é APAGADO do
 * banco. Quem já usou não pode sumir por inteiro (a trilha de auditoria é imutável e aponta para
 * ele): o registro sai da lista e TODOS os dados pessoais são apagados, sobrando só o número
 * interno que a auditoria referencia. Devolve 'apagado' ou 'anonimizado'.
 */
function apagar_usuario(array $alvo): string
{
    $id = $alvo['id'];
    revogar_sessoes($id);
    executar('DELETE FROM sobreaviso WHERE user_id = ?', [$id]);
    try {
        executar('DELETE FROM celulares_internos WHERE dono_id = ?', [$id]);
    } catch (PDOException $e) {
        // 42703 = coluna dono_id ainda não existe (atualização do banco pendente): não impede apagar.
        if ($e->getCode() !== '42703') {
            throw $e;
        }
    }
    $naAuditoria = (int) uma('SELECT count(*) AS n FROM audit_log WHERE actor_id = ?', [$id])['n'];
    if ($naAuditoria === 0) {
        try {
            executar('DELETE FROM users WHERE id = ?', [$id]);
            remover_arquivo($alvo['avatar_key']);
            return 'apagado';
        } catch (PDOException $e) {
            // Tem publicações, mensagens ou outro vínculo: cai no apagamento dos dados pessoais.
            if ($e->getCode() !== '23503') {
                throw $e;
            }
        }
    }
    executar(
        "UPDATE users SET nome = 'Usuário removido', username = ?, email = NULL, cargo = NULL, telefone_interno = NULL,
                avatar_key = NULL, setor_id = NULL, password_hash = ?, must_change_password = true,
                status = 'disabled', disabled_at = now(), anonymized_at = now(), updated_at = now()
          WHERE id = ?",
        ['removido-' . substr($id, 0, 8), hash_senha(bin2hex(random_bytes(16))), $id],
    );
    remover_arquivo($alvo['avatar_key']);
    return 'anonimizado';
}

function desligar_usuario()
{
    $user = exigir('user:disable');
    $id = exigir_id();
    if ($id === $user['id']) {
        json(['erro' => 'Você não pode desligar a própria conta.']);
    }
    $alvo = uma('SELECT * FROM users WHERE id = ?', [$id]) ?? json(['erro' => 'Usuário não encontrado.']);
    if ($alvo['role'] === 'ADMIN' && $alvo['status'] === 'active' && admins_ativos() <= 1) {
        json(['erro' => 'Este é o único administrador ativo.']);
    }
    $resultado = apagar_usuario($alvo);
    auditar($user['id'], 'DESLIGAR', 'Usuário', $id, null, ['nome' => $alvo['nome'], 'resultado' => $resultado]);
    json(['ok' => $resultado === 'apagado'
        ? "{$alvo['nome']} desligado e apagado."
        : "{$alvo['nome']} desligado e apagado da lista. A auditoria continua guardada, sem dados pessoais."]);
}

function reativar_usuario()
{
    $user = exigir('user:disable');
    $id = exigir_id();
    $alvo = uma('SELECT * FROM users WHERE id = ?', [$id]) ?? json(['erro' => 'Usuário não encontrado.']);
    executar("UPDATE users SET status = 'active', disabled_at = NULL, updated_at = now() WHERE id = ?", [$id]);
    auditar($user['id'], 'REATIVAR', 'Usuário', $id, null, ['nome' => $alvo['nome']]);
    json(['ok' => "{$alvo['nome']} reativado."]);
}
