# Publicar na hospedagem da Locaweb (só PHP)

O plano atual (Hospedagem Profissional I) não roda Node.js. Por isso a intranet tem uma segunda
forma de publicação:

- **as telas** são geradas como páginas prontas (HTML, JavaScript e CSS) que o Apache só entrega;
- **o servidor** (login, permissões, cadastros, auditoria, fotos, importação de planilha) é uma API
  em **PHP**, em `api/`, com as mesmas regras da versão Node;
- **o banco** é o mesmo PostgreSQL (`intranet_rs`). As contas e senhas valem nas duas versões.

## 1. Gerar o pacote (no computador da TI)

```bash
pnpm install
pnpm build:pacotes
pnpm --filter @intranet/web empacotar
```

Sai em `apps/web/hospedagem/`:

| Pasta / arquivo           | Para onde vai na hospedagem                                             |
| ------------------------- | ----------------------------------------------------------------------- |
| `intranet/`               | dentro de `public_html/` (fica `public_html/intranet/`)                 |
| `intranet-dados/`         | **ao lado** de `public_html/`, nunca dentro (guarda a senha e as fotos) |
| `intranet-hospedagem.zip` | as duas pastas num arquivo só, se preferir subir e extrair pelo painel  |

São cerca de 200 arquivos (1,3 MB). **Não suba** `node_modules`, `.env`, `.git` nem o código-fonte.

## 2. Configurar (uma vez)

1. No painel da Locaweb, escolha **PHP 8.1 ou mais novo** para o site (8.2 ou 8.3 recomendado).
2. Em `intranet-dados/`, copie `config.exemplo.php` para **`config.php`** e preencha a senha do banco.
   Esse arquivo fica fora do site: ninguém consegue abri-lo pelo navegador.
3. Confirme que `intranet-dados/arquivos/` pode ser gravada (permissão 750 ou 755). É onde ficam as
   fotos, logos e banners enviados.
4. O site precisa de **HTTPS** (`https://raiosom.com.br/intranet`). Sem HTTPS o login não funciona
   (o cookie de sessão é seguro). O `.htaccess` já manda quem abrir por `http://` para `https://`.

O banco já tem as tabelas (foram criadas com `pnpm db:deploy`). Quando uma versão nova trouxer
mudança no banco, rode de novo `pnpm db:deploy` no computador da TI, apontando para o banco de
produção, **antes** de subir o pacote novo.

## 3. Conferir

- `https://raiosom.com.br/intranet/` abre a tela de login.
- `https://raiosom.com.br/intranet/api/_lib/` responde **403** (proibido). Se abrir uma lista de
  arquivos, o `.htaccess` não está valendo: avise a TI antes de liberar para a equipe.
- Entre com `admin.intranet`: o sistema pede para trocar a senha no primeiro acesso.

## 4. Atualizar depois

Gere o pacote de novo e substitua **só** `public_html/intranet/`. A pasta `intranet-dados/`
(config e fotos) não muda.

## Chat

Conversas diretas e grupos, com imagens, PDF, Word e Excel, mensagens não lidas, "Visto", editar e
apagar a própria mensagem. Aparece no menu lateral como **Chat**.

- **Como funciona:** sem servidor de tempo real, o navegador pergunta por novidades a cada poucos
  segundos (3 s na conversa aberta, 6 s na lista, 20 s no resto da intranet, 60 s com a aba
  escondida). Uma mensagem leva até uns 3 segundos para aparecer para a outra pessoa.
- **Quem cria grupo:** supervisores e administradores. Qualquer pessoa conversa com qualquer pessoa.
- **Privacidade:** só os participantes veem a conversa e baixam os anexos (quem não participa recebe
  "não encontrada"). Os arquivos ficam em `intranet-dados/arquivos/chat`, fora do site.
- **Guarda:** mensagens e anexos com mais de 180 dias são apagados sozinhos. Para mudar, ponha
  `'chat_retencao_dias' => 90,` no `config.php`. O prazo para editar ou apagar a própria mensagem é
  de 60 minutos (`'chat_edicao_min' => 30,`).
- **Limites:** 4000 caracteres por mensagem, até 10 arquivos de 25 MB, 30 mensagens por minuto por pessoa.
- **Desligar:** gere o pacote com `INTRANET_CHAT=0 pnpm --filter @intranet/web empacotar`.
- **Ainda não tem:** reações com emoji, responder citando, fixar/silenciar conversa, "digitando…" e
  "online agora" (precisam de tempo real ou de novas tabelas). Os botões ficam escondidos para não
  prometer o que não existe.
- **Não coloque dado de paciente no chat.** As mensagens ficam no banco da clínica por 180 dias.

## Segurança desta versão

- Senhas com argon2id (as mesmas da versão Node); sessão por token aleatório guardado só como hash;
  sai sozinha depois de 30 minutos sem uso e em no máximo 12 horas.
- Bloqueio depois de 5 senhas erradas (15 minutos).
- Toda ação confere a permissão no PHP (esconder botão é só aparência).
- Pedidos de outro site são recusados (cabeçalho próprio + conferência da origem).
- Cada página leva uma política de segurança (CSP) que só deixa rodar os scripts do próprio site.
- Fotos e logos ficam fora da pasta pública e só abrem para quem está logado.
- Trilha de auditoria no banco, que não pode ser alterada nem apagada.

## Problemas comuns

| Sintoma                                      | Causa e solução                                                                   |
| -------------------------------------------- | --------------------------------------------------------------------------------- |
| "Erro 500" em tudo                           | O `.htaccess` usa algo que o plano não permite: apague a linha `Options -Indexes` |
| Login não entra e volta para o login         | Site aberto por `http://` ou HTTPS desativado no painel                           |
| "Configuração da intranet não encontrada"    | Falta `intranet-dados/config.php` ao lado de `public_html`                        |
| "Não foi possível concluir" em qualquer ação | Senha do banco errada no `config.php` ou a extensão `pdo_pgsql` desligada no PHP  |
| Foto não sobe                                | `intranet-dados/arquivos` sem permissão de escrita                                |

## Testar no computador (TI)

```bash
# banco de teste + pacote
pnpm --filter @intranet/web empacotar
INTRANET_CONFIG=<config.php de teste> PHP_CGI=<php-cgi> node apps/web/scripts/servidor-teste.mjs 8080
node apps/web/e2e-real/hospedagem-php.mjs   # 47 verificações no navegador
```

## Relatório de uso do chat (Administração → Relatório do chat)

Para a gestão acompanhar **só a quantidade de uso** do chat (LGPD: o conteúdo das conversas nunca é
lido nem exibido por nenhuma tela ou rota).

- **Supervisor** (`chat:report`): vê, para as pessoas do **próprio setor**, mensagens, conversas, dias
  com uso e última mensagem, e baixa a planilha (.csv).
- **Administrador**: o mesmo, para todos os setores, com filtro por setor.
- O chat mostra um aviso fixo de que a gestão acompanha a quantidade de uso, sem ler as conversas.
- Rota: `GET ?r=chat-relatorio` (`_lib/relatorio-chat.php`).

## CIPA, Brigadistas, Corpo Clínico e Convênios (blocos com foto)

- **CIPA** e **Brigadistas** (menu lateral): cada pessoa tem foto, nome, função na equipe e setor
  (opcional). Cadastro em Administração → CIPA / Brigadistas, só para **Administrador**
  (`equipe:write`, Supervisor e Admin; pode associar a uma conta via `user_id`). Tabela `equipe_membros`; foto servida por `arquivos/equipe/<id>`.
- **Corpo Clínico**: nome, conselho (**CRM** ou **CRO**) + número, especialidade e unidades, em blocos
  com a foto grande. Os dias de atendimento deixaram de ser usados.
- **Convênios**: logo, nome, situação e o **link de autorização**. Com link, o bloco ganha o botão
  "Autorize aqui", que abre o endereço em outra aba. Só aceita `http://` ou `https://`.
- Migrações novas (`pnpm db:deploy`): `20261023120000_equipes_cipa_brigada`,
  `20261024120000_medicos_conselho` (médicos existentes viram CRM) e
  `20261024130000_convenios_link_autorizacao` (exames cobertos/regra de autorização ficam guardados,
  mas deixam de aparecer).

## Visualizador de anexos do chat

Imagem abre em tela quase cheia (como o WhatsApp Web): zoom pelos botões, roda do mouse, duplo
clique e pinça; arrastar move; Baixar e fechar na barra do alto. O menu "…" da mensagem (agora
dentro do balão) tem "Baixar anexo".

## Meus contatos, Serviços e senha

- **Meus contatos** (menu da conta → "Meus contatos", rota `/meus-contatos/`): qualquer pessoa cadastra o
  **próprio sobreaviso** e os **próprios telefones**. O servidor só aceita registros dela (permissão
  `contato:own`; a gestão, `directory:write`, continua editando tudo). Telefone de pessoa fica no nome
  dela (`celulares_internos.dono_id`), aparece em Ramais e Contatos e é apagado quando a conta é
  apagada. Não entra no card da home. Precisa da migração `20261026120000_contatos_proprios`.
- **Ramais** e **Serviços** (endereços dos sistemas): **Supervisor e Administrador** (`directory:write`
  e `links:write`).
- **Senha**: mínimo de **6 caracteres** (antes 10). Vale para troca de senha e para
  `definir-senha-admin.php`; senhas já existentes continuam valendo.

## Editar perfil e gestão de grupos do chat

**Não há migração de banco**: tudo usa colunas que já existem (`users.email`, `users.telefone_interno`,
`users.avatar_key`, `conversations.nome`, `conversations.avatar_key`, `conversation_members.role_no_grupo`).

**Editar perfil** (Meu perfil → Editar perfil, rota `POST ?r=perfil-editar`)

- Cada pessoa edita **só o próprio** nome, e-mail, telefone e foto. O id vem da sessão, nunca do pedido;
  usuário, perfil de acesso, setor e senha continuam só com a TI.
- O telefone é gravado em `users.telefone_interno` (3 a 11 dígitos: ramal, número local ou com DDD).
- O e-mail é só dado de contato e precisa ser único. O login é pelo usuário (não há provedor externo de
  autenticação), então trocar o e-mail não mexe no acesso.
- A foto nova só vale ao salvar; "Remover" volta ao avatar de iniciais. A página recarrega a sessão sozinha.

**Administrador do grupo** é quem tem `role_no_grupo = 'OWNER'` naquele grupo (quem criou e quem foi
promovido; pode haver vários). É independente do perfil na intranet: um Administrador da intranet que não
é admin do grupo **não** gerencia o grupo. Todas as rotas abaixo conferem isso no PHP, dentro de uma
transação que tranca os participantes do grupo (`_lib/chat-grupo.php`):

| Rota (POST)            | O que faz                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `chat-grupo-nome`      | Renomeia o grupo                                                                    |
| `chat-grupo-foto`      | Troca (`fotoAcao=nova` + arquivo `foto`) ou remove (`fotoAcao=remover`) a foto      |
| `chat-grupo-adicionar` | Adiciona `userIds[]` (só contas ativas; ninguém entra duas vezes)                   |
| `chat-grupo-remover`   | Tira `userId` do grupo; as mensagens e arquivos dele continuam no histórico         |
| `chat-grupo-admin`     | `admin: true` promove, `admin: false` tira a função                                 |

Regras: o grupo nunca fica sem administrador ativo; ninguém se remove por `chat-grupo-remover`; quem entra
vê o histórico, mas a conversa não vira "não lida". Mudanças chegam aos outros participantes pela consulta
periódica do chat (até ~3 s com a conversa aberta; a lista de participantes só é reenviada quando muda).
Cada ação vai para a trilha de auditoria (entidade "Grupo de chat"). A foto do grupo sai por
`?r=arquivo&tipo=grupo` e só para quem participa.
