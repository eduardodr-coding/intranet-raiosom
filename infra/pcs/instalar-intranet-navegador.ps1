<#
.SYNOPSIS
  Faz o Google Chrome e o Microsoft Edge abrirem a intranet ao iniciar, no botão Início e
  em cada nova aba.

.DESCRIPTION
  Grava políticas de máquina (HKLM) para todos os usuários deste PC:
    RestoreOnStartup = 4 e RestoreOnStartupURLs = [URL]   (abrir páginas específicas)
    HomepageLocation = URL, HomepageIsNewTabPage = 0, ShowHomeButton = 1
    NewTabPageLocation = URL
  Chrome: HKLM\SOFTWARE\Policies\Google\Chrome
  Edge:   HKLM\SOFTWARE\Policies\Microsoft\Edge

  Pode rodar quantas vezes quiser (idempotente): só grava o que estiver diferente e mostra o
  que fez. Para desfazer, use desfazer-intranet-navegador.ps1.

  Precisa ser executado como administrador.

  Com -PcCompartilhado (PCs de uso comum, como o "Atendimento") grava também:
    PasswordManagerEnabled = 0   (o navegador não oferece salvar a senha de ninguém)
    SyncDisabled = 1, BrowserSignin = 0   (nada de entrar com conta Google/Microsoft)
    AutofillAddressEnabled = 0, AutofillCreditCardEnabled = 0
  Assim, quem usa o PC depois não encontra usuário e senha de outra pessoa preenchidos.

.PARAMETER Url
  Endereço da intranet. Padrão: https://intranet.raiosom.com

.PARAMETER PcCompartilhado
  Para PCs de uso comum (como o "Atendimento"): o navegador deixa de oferecer salvar senhas, de
  sincronizar com conta Google/Microsoft e de preencher endereços e cartões. Grava
  PasswordManagerEnabled=0, SyncDisabled=1, BrowserSignin=0, AutofillAddressEnabled=0 e
  AutofillCreditCardEnabled=0. Assim, quem usa o PC depois não encontra usuário e senha de outra
  pessoa preenchidos. Não use nos PCs pessoais dos supervisores.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\instalar-intranet-navegador.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\instalar-intranet-navegador.ps1 -Url http://192.168.0.10
#>
[CmdletBinding()]
param(
  [string]$Url = 'https://intranet.raiosom.com',
  [switch]$PcCompartilhado
)

$ErrorActionPreference = 'Stop'

$principal = New-Object Security.Principal.WindowsPrincipal(
  [Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Warning 'Este script precisa ser executado como administrador.'
  Write-Warning 'Clique com o botao direito no PowerShell > "Executar como administrador" e rode de novo.'
  exit 1
}

$uri = $null
if (-not [Uri]::TryCreate($Url, [UriKind]::Absolute, [ref]$uri) -or
    ($uri.Scheme -ne 'http' -and $uri.Scheme -ne 'https')) {
  Write-Error "URL invalida: '$Url'. Use um endereco completo comecando com http:// ou https://."
  exit 1
}

$navegadores = [ordered]@{
  'Google Chrome'    = 'HKLM:\SOFTWARE\Policies\Google\Chrome'
  'Microsoft Edge'   = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge'
}

$alteracoes = 0

function Set-Politica {
  param([string]$Chave, [string]$Nome, $Valor, [string]$Tipo)
  if (-not (Test-Path $Chave)) {
    New-Item -Path $Chave -Force | Out-Null
  }
  $atual = (Get-ItemProperty -Path $Chave -Name $Nome -ErrorAction SilentlyContinue).$Nome
  if ($null -ne $atual -and "$atual" -eq "$Valor") {
    Write-Host "    = $Nome ja era $Valor"
    return
  }
  New-ItemProperty -Path $Chave -Name $Nome -Value $Valor -PropertyType $Tipo -Force | Out-Null
  if ($null -eq $atual) {
    Write-Host "    + $Nome = $Valor"
  } else {
    Write-Host "    ~ $Nome : $atual -> $Valor"
  }
  $script:alteracoes++
}

Write-Host "Intranet: $Url"
foreach ($nome in $navegadores.Keys) {
  $chave = $navegadores[$nome]
  Write-Host ""
  Write-Host "$nome ($chave)"
  Set-Politica $chave 'RestoreOnStartup' 4 'DWord'
  Set-Politica $chave 'HomepageLocation' $Url 'String'
  Set-Politica $chave 'HomepageIsNewTabPage' 0 'DWord'
  Set-Politica $chave 'ShowHomeButton' 1 'DWord'
  Set-Politica $chave 'NewTabPageLocation' $Url 'String'

  if ($PcCompartilhado) {
    Set-Politica $chave 'PasswordManagerEnabled' 0 'DWord'
    Set-Politica $chave 'SyncDisabled' 1 'DWord'
    Set-Politica $chave 'BrowserSignin' 0 'DWord'
    Set-Politica $chave 'AutofillAddressEnabled' 0 'DWord'
    Set-Politica $chave 'AutofillCreditCardEnabled' 0 'DWord'
  }

  # Lista de páginas ao iniciar: só a intranet (o valor "1" da subchave).
  $lista = "$chave\RestoreOnStartupURLs"
  Set-Politica $lista '1' $Url 'String'
  if (Test-Path $lista) {
    $outros = (Get-Item $lista).Property | Where-Object { $_ -ne '1' }
    foreach ($v in $outros) {
      Write-Warning "    $nome tambem abre '$((Get-ItemProperty $lista).$v)' ao iniciar (valor $v, mantido)."
    }
  }
}

Write-Host ""
if ($alteracoes -eq 0) {
  Write-Host 'Nada a fazer: as politicas ja estavam configuradas.'
} else {
  Write-Host "Pronto: $alteracoes valor(es) gravado(s)."
}
Write-Host 'Feche e abra o navegador. Para conferir: chrome://policy e edge://policy.'
