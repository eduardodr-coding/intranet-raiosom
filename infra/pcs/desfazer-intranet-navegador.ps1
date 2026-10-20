<#
.SYNOPSIS
  Desfaz o instalar-intranet-navegador.ps1: remove só os valores que ele cria.

.DESCRIPTION
  Remove, no Chrome e no Edge (HKLM\SOFTWARE\Policies\...):
    RestoreOnStartup, HomepageLocation, HomepageIsNewTabPage, ShowHomeButton,
    NewTabPageLocation, o valor "1" de RestoreOnStartupURLs e, se existirem, as políticas de PC
    compartilhado (PasswordManagerEnabled, SyncDisabled, BrowserSignin e Autofill*).
  Outras políticas da máquina ficam como estão. Subchaves que ficarem vazias são apagadas.

  Precisa ser executado como administrador.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\desfazer-intranet-navegador.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$principal = New-Object Security.Principal.WindowsPrincipal(
  [Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Warning 'Este script precisa ser executado como administrador.'
  Write-Warning 'Clique com o botao direito no PowerShell > "Executar como administrador" e rode de novo.'
  exit 1
}

$navegadores = [ordered]@{
  'Google Chrome'  = 'HKLM:\SOFTWARE\Policies\Google\Chrome'
  'Microsoft Edge' = 'HKLM:\SOFTWARE\Policies\Microsoft\Edge'
}
$valores = 'RestoreOnStartup', 'HomepageLocation', 'HomepageIsNewTabPage', 'ShowHomeButton',
  'NewTabPageLocation'

$removidos = 0

function Remove-Politica {
  param([string]$Chave, [string]$Nome)
  if (-not (Test-Path $Chave)) { return }
  $atual = (Get-ItemProperty -Path $Chave -Name $Nome -ErrorAction SilentlyContinue).$Nome
  if ($null -eq $atual) { return }
  Remove-ItemProperty -Path $Chave -Name $Nome
  Write-Host "    - $Nome (era $atual)"
  $script:removidos++
}

# Apaga a chave só se não sobrou nenhum valor nem subchave (outras políticas continuam).
function Remove-SeVazia {
  param([string]$Chave)
  if (-not (Test-Path $Chave)) { return }
  $item = Get-Item $Chave
  if ($item.Property.Count -eq 0 -and $item.SubKeyCount -eq 0) {
    Remove-Item $Chave
    Write-Host "    - chave vazia $Chave"
  }
}

foreach ($nome in $navegadores.Keys) {
  $chave = $navegadores[$nome]
  Write-Host ""
  Write-Host "$nome ($chave)"
  foreach ($v in $valores) { Remove-Politica $chave $v }
  Remove-Politica "$chave\RestoreOnStartupURLs" '1'
  Remove-SeVazia "$chave\RestoreOnStartupURLs"
  Remove-SeVazia $chave
}

Write-Host ""
if ($removidos -eq 0) {
  Write-Host 'Nada a desfazer: nenhum valor do instalador encontrado.'
} else {
  Write-Host "Pronto: $removidos valor(es) removido(s). Feche e abra o navegador."
}
