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
