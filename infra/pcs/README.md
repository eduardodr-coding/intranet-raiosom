# Intranet como página inicial nos PCs

Sem Active Directory não há GPO. Por isso, em cada PC gravamos as políticas de máquina do
Google Chrome e do Microsoft Edge. Com elas, os dois navegadores abrem a intranet ao iniciar,
no botão Início e em cada nova aba, para todos os usuários do PC.

| Arquivo                           | O que faz                                                                  |
| --------------------------------- | -------------------------------------------------------------------------- |
| `instalar-intranet-navegador.ps1` | Grava as políticas. Aceita `-Url`. Mostra o que mudou e pode ser repetido. |
| `desfazer-intranet-navegador.ps1` | Remove só os valores que o instalador grava.                               |
| `instalar-intranet-navegador.reg` | O mesmo, com duplo clique, para `https://intranet.raiosom.com`.            |
| `desfazer-intranet-navegador.reg` | Desfaz o `.reg` (ou o `.ps1`).                                             |

Políticas gravadas em `HKLM\SOFTWARE\Policies\Google\Chrome` e
`HKLM\SOFTWARE\Policies\Microsoft\Edge`:

- `RestoreOnStartup = 4` e `RestoreOnStartupURLs = [URL]`: ao abrir, carrega a intranet.
- `HomepageLocation = URL`, `HomepageIsNewTabPage = 0` e `ShowHomeButton = 1`: o botão Início leva à intranet.
- `NewTabPageLocation = URL`: cada nova aba abre a intranet.

## Como rodar em cada PC

Precisa de uma conta de **administrador** do PC.

**Pelo pen drive**

1. Copie a pasta `infra/pcs` para o pen drive.
2. No PC, abra o menu Iniciar, digite `PowerShell`, clique com o botão direito e escolha
   **Executar como administrador**.
3. Vá até o pen drive (troque `E:` pela letra dele) e rode:

   ```powershell
   cd E:\pcs
   powershell -ExecutionPolicy Bypass -File .\instalar-intranet-navegador.ps1
   ```

   Ou clique duas vezes em `instalar-intranet-navegador.reg` e confirme. Ele só serve para a
   URL padrão.

**Por acesso remoto** (AnyDesk, Assistência Rápida etc.): copie a pasta para o PC, por
exemplo para `C:\TI\pcs`, e siga os passos 2 e 3 a partir dela.

Se o script disser que não está como administrador, nada foi gravado. Abra o PowerShell como
administrador e rode de novo.

**PCs compartilhados (Atendimento, recepção)**: rode também a proteção extra, para o
navegador não oferecer salvar a senha de ninguém nem entrar com conta Google/Microsoft. Sem isso,
o próximo a usar o PC encontra usuário e senha de outra pessoa preenchidos:

```powershell
powershell -ExecutionPolicy Bypass -File .instalar-intranet-navegador.ps1 -PcCompartilhado
```

Ou clique duas vezes em `instalar-pc-compartilhado.reg`. Não use nos PCs pessoais dos supervisores.
Para desfazer tudo, use `desfazer-intranet-navegador` (.ps1 ou .reg).

## Como conferir

Feche **todas** as janelas do navegador e abra de novo.

- Chrome: acesse `chrome://policy`. As seis políticas aparecem com origem "Plataforma" e
  status "OK". Se não aparecerem, clique em **Recarregar políticas**.
- Edge: acesse `edge://policy` e confira da mesma forma.

O navegador passa a mostrar "Gerenciado pela sua organização". Isso é esperado.

## Como trocar a URL depois

Por exemplo, para passar de `http` para `https` quando o certificado estiver instalado. Rode o
instalador de novo com a URL nova. Ele troca só o que mudou e mostra `antigo -> novo`:

```powershell
powershell -ExecutionPolicy Bypass -File .\instalar-intranet-navegador.ps1 -Url https://intranet.raiosom.com
```

Para usar o `.reg` com outra URL, edite o arquivo no Bloco de Notas e troque o endereço nas 6
linhas.

## Como desfazer

```powershell
powershell -ExecutionPolicy Bypass -File .\desfazer-intranet-navegador.ps1
```

O script remove só os valores acima, mantém as outras políticas do PC e apaga as chaves que
ficarem vazias. O `desfazer-intranet-navegador.reg` também remove os valores, mas o Windows pode
deixar as chaves vazias para trás. Elas não fazem efeito nenhum.

Se o PC já tinha uma página inicial definida por política antes do instalador, ela não volta
sozinha. Configure-a de novo.

## Quando houver Active Directory

Estas mesmas políticas vão para uma GPO. Use os modelos ADMX do Chrome e do Edge e configure em
Configuração do Computador > Modelos Administrativos > Google Chrome / Microsoft Edge > Página
inicial, página de nova guia e inicialização. A partir daí, rode o `desfazer` nos PCs para que
a configuração fique só na GPO.
