# Implantação em raiosom.com.br/intranet

Guia para subir a intranet no servidor da Locaweb. É **um único aplicativo Node.js** (o site e o
login rodam juntos) que fala com o **PostgreSQL hospedado** e guarda as imagens enviadas numa pasta
do próprio servidor.

> **Combinado para este período:** o site fica no domínio público `raiosom.com.br/intranet`, **sem
> dado de paciente**. Chat e mural ficam desligados. Depois a intranet migra para um domínio com
> acesso só pela rede da clínica. O que está neste guia continua valendo na migração.

## 1. O que o servidor precisa ter

| Item              | Detalhe                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| Node.js           | versão 24 ou mais nova                                                                                     |
| pnpm              | versão 12 (`corepack enable pnpm`)                                                                         |
| HTTPS             | **obrigatório**. O cookie de sessão só é enviado por HTTPS. Sem certificado válido ninguém consegue entrar |
| Disco persistente | para a pasta das imagens (`STORAGE_DIR`). Se o servidor for recriado e a pasta se perder, as fotos somem   |
| Rede              | saída para o PostgreSQL do provedor (porta 5432)                                                           |
| Proxy             | `/intranet` do domínio encaminhado para o Node (seção 5)                                                   |

## 2. Variáveis de ambiente (arquivo `.env` na raiz do projeto)

Copie `.env.example` para `.env` e preencha. **O `.env` nunca vai para o git.**

| Variável               | Valor                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`             | `production`                                                                                            |
| `DATABASE_URL`         | `postgresql://USUARIO:SENHA@HOST:5432/BANCO?sslmode=require` (senha com `@` vira `%40`)                 |
| `DB_SSL_VERIFICAR`     | `1`. Use `0` **só** enquanto o certificado do banco no provedor estiver vencido                         |
| `INTRANET_BASE_PATH`   | `intranet` (precisa estar definido no **build** e ao **rodar**)                                         |
| `INTRANET_PUBLIC_HOST` | `raiosom.com.br`                                                                                        |
| `STORAGE_DIR`          | caminho absoluto de uma pasta persistente, ex.: `/var/intranet/storage`                                 |
| `INTRANET_HTTPS`       | `1` depois de conferir que o HTTPS funciona (liga o HSTS de 1 dia; ajuste com `INTRANET_HSTS_SEGUNDOS`) |
| `INTRANET_DEMO`        | `0`                                                                                                     |
| `INTRANET_CHAT`        | `0`                                                                                                     |
| `INTRANET_MURAL`       | `0`                                                                                                     |
| `SESSION_IDLE_MINUTES` | `30` (sai sozinho depois de 30 min parado)                                                              |
| `SESSION_MAX_HOURS`    | `12`                                                                                                    |

## 3. Primeira instalação

```bash
git clone <repositório> intranet && cd intranet
pnpm install --frozen-lockfile
# crie o .env (seção 2)

pnpm build:web           # gera os pacotes e o site, já com o subcaminho /intranet
pnpm db:deploy           # cria as tabelas no banco (usa o DATABASE_URL do .env)
```

Carga inicial e primeiro Administrador (**faça uma vez**):

```bash
SEED_ADMIN_USERNAME=admin.intranet SEED_ADMIN_NAME="Administrador" \
SEED_ADMIN_PASSWORD='<senha forte>' pnpm seed
pnpm seed:ramais
```

- A senha do Administrador **não fica em arquivo**: ela vai só nesse comando e a conta nasce com
  **troca de senha obrigatória** no primeiro acesso.
- `pnpm seed` também cadastra os 17 setores e os 6 links dos portais.
- Rodar de novo não duplica nada.

## Criando as contas da equipe

**Pelo painel (mais fácil):** entre como administrador, vá em **Administração > Usuários > Importar planilha**, escolha o arquivo **.xlsx** (Excel) ou **.csv**, clique em **Conferir planilha** e, se estiver tudo certo, em **Criar contas**. O navegador baixa o arquivo com as senhas temporárias (elas não aparecem de novo). Cada pessoa é **obrigada a trocar a senha no primeiro acesso**. Limite: 2 MB e 500 linhas por vez. A alternativa por terminal está abaixo.

Cada pessoa precisa de uma conta. Monte uma planilha CSV (modelo em `docs/exemplo-usuarios.csv`) com as
colunas **nome, usuario, perfil, setor, cargo, email**. Só o nome é obrigatório: sem `usuario` ele vira
`primeiro.ultimo` (ex.: Maria da Conceição Souza → `maria.souza`). O `perfil` é `funcionario`
(padrão), `supervisor` ou `admin`.

```bash
pnpm usuarios:importar planilha.csv --simular        # confere tudo e mostra os problemas, sem gravar
pnpm usuarios:importar planilha.csv --criar-setores  # cria as contas (e os setores que ainda não existem)
```

- Cada conta nasce com **troca de senha obrigatória** no primeiro acesso.
- Quem já existe é pulado, então dá para rodar de novo com a planilha atualizada.
- O comando gera `credenciais-AAAA-MM-DD.csv` ao lado da planilha, com a **senha temporária de cada
  pessoa em texto**. Entregue uma a uma (pessoalmente ou por ramal, nunca por e-mail ou chat) e
  **apague o arquivo** em seguida. Ele está no `.gitignore`.
- Contas compartilhadas (como "Atendimento") funcionam, mas a auditoria só enxerga "Atendimento", não a
  pessoa. Prefira uma conta por pessoa quando der.

Iniciar:

```bash
pnpm start:web           # escuta em 127.0.0.1:3000 (mude com PORT=3100)
```

### Mantendo no ar

O processo precisa subir sozinho e reiniciar se cair. Exemplo com **pm2**:

```bash
npm i -g pm2
pm2 start "pnpm start:web" --name intranet
pm2 save && pm2 startup
```

(Se a hospedagem tiver painel próprio para aplicações Node, use o comando `pnpm start:web` nele.)

## 4. Atualizar para uma versão nova

```bash
git pull
pnpm install --frozen-lockfile
pnpm build:web
pnpm db:deploy           # só aplica as mudanças de banco que ainda não foram aplicadas
pm2 restart intranet
```

**Voltar atrás:** `git checkout <versão anterior>`, `pnpm build:web`, `pm2 restart intranet`. As
mudanças de banco só **acrescentam**; antes de uma atualização com mudança de banco, faça um backup.

## 5. Proxy reverso (`/intranet` → Node)

O proxy da hospedagem precisa **manter o caminho** (`/intranet/...` chega ao Node como
`/intranet/...`) e repassar estes cabeçalhos:

```
Host:               raiosom.com.br
X-Forwarded-Host:   raiosom.com.br
X-Forwarded-Proto:  https
X-Forwarded-For:    <IP real do visitante>
```

Exemplo em Nginx:

```nginx
location /intranet {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;   # sobrescreve: não confie no valor que o cliente mandou
    client_max_body_size 10m;                         # envio de fotos
}
```

- `X-Forwarded-For` precisa ser **sobrescrito** pelo proxy. O bloqueio por tentativas de senha e a
  auditoria usam esse IP.
- Sem `X-Forwarded-Host`/`INTRANET_PUBLIC_HOST` os formulários falham com "Invalid Server Actions
  request".

## 6. Antes de abrir para a equipe

- [ ] Acessar `https://raiosom.com.br/intranet` e ver a tela de login (sem aviso de "não seguro")
- [ ] `https://raiosom.com.br/login` e `https://raiosom.com.br/` **não** podem abrir a intranet (404)
- [ ] Entrar com o Administrador, trocar a senha e conferir que ela vale no próximo login
- [ ] Errar a senha 5 vezes e ver o bloqueio de 15 minutos
- [ ] Cadastrar um convênio de teste com logo, ver na página Convênios e **excluir**
- [ ] Conferir em **Administração > Auditoria** que as ações aparecem
- [ ] `INTRANET_DEMO=0`, `INTRANET_CHAT=0`, `INTRANET_MURAL=0` e **nenhum** usuário `*.teste` no banco
- [ ] Certificado do banco válido e `DB_SSL_VERIFICAR=1`
- [ ] Senha do banco trocada depois de qualquer exposição e com 16+ caracteres
- [ ] Backup do banco e da pasta `STORAGE_DIR` agendado **e restauração testada**
- [ ] Ninguém publica dado de paciente (aviso para a equipe)
- [ ] Contas da equipe criadas, senhas entregues e o arquivo `credenciais-*.csv` apagado
- [ ] Pelo menos **dois** administradores (se um perder a senha o outro redefine)

## 7. Backup

- **Banco:** `pg_dump` diário (ex.: `pg_dump "$DATABASE_URL" | gzip > intranet-$(date +%F).sql.gz`),
  guardado fora do servidor e **criptografado**. Teste a restauração num banco vazio antes de
  confiar nele.
- **Imagens:** copie a pasta `STORAGE_DIR` junto com o banco.
- O que não precisa de backup: sessões e tentativas de login (se perdidas, as pessoas só entram de
  novo).

## 8. Testes automáticos

| Comando                                 | O que faz                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| `pnpm test`                             | testes de permissão, validação e tema                                                   |
| `pnpm test:e2e`                         | telas no navegador, em modo demonstração (não usa o banco)                              |
| `node apps/web/e2e-real/fluxo-real.mjs` | **login e cadastros de verdade** num schema isolado `teste` do mesmo banco (porta 3200) |
| `node apps/web/e2e-real/subcaminho.mjs` | confere o site em produção sob `/intranet` (porta 3300)                                 |

Para rodar os dois últimos: crie o schema isolado com `DATABASE_URL=...&schema=teste pnpm db:deploy`,
prepare as contas com `node apps/web/e2e-real/preparar-schema-teste.mjs` e suba o site apontando
para esse mesmo `DATABASE_URL`. Esses testes **nunca** tocam o schema `public` (dados reais).

## 9. Problemas comuns

| Sintoma                                                                          | Causa e solução                                                                                                         |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Login não entra e volta para a tela de login                                     | Site aberto por `http`: o cookie de sessão exige HTTPS                                                                  |
| "Invalid Server Actions request"                                                 | Falta `INTRANET_PUBLIC_HOST` ou o proxy não repassa `X-Forwarded-Host`                                                  |
| Todas as páginas dão 404                                                         | `INTRANET_BASE_PATH` não está definido ao **rodar** (precisa nos dois momentos)                                         |
| `certificate has expired` ao conectar no banco                                   | Certificado do provedor vencido: peça a renovação. Enquanto isso, `DB_SSL_VERIFICAR=0`                                  |
| Fotos somem depois de reiniciar o servidor                                       | `STORAGE_DIR` está numa pasta que não é persistente                                                                     |
| No desenvolvimento, botões não respondem                                         | Abra por `http://localhost:3000`, não por `127.0.0.1` (o servidor de desenvolvimento do Next só hidrata em `localhost`) |
| No Windows (Git Bash), `INTRANET_BASE_PATH=/intranet` vira um caminho do Windows | Escreva `intranet` sem a barra                                                                                          |
