---
title: "Mostra-me o teu perfil!"
description: "O que é um perfil PowerShell, os quatro locais de perfil e como criar um, com um exemplo prático."
date: 2022-04-21
lang: "pt-pt"
tags: ["PowerShell"]
translationKey: "montre-moi-ton-profile--1enh"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/montre-moi-ton-profile--1enh) (em francês).*

_Informação_

Este artigo foi escrito para uma apresentação do [French PowerShell User Group](https://frpsug.com).

Esta apresentação pode ser vista no YouTube, no [canal do FRPSUG](https://youtu.be/kRwxrg7c94o)

## O que é um perfil?

Obviamente, é a primeira pergunta que se pode fazer ;-)

Um perfil PowerShell é simplesmente um script:

* com um nome especial
* que está numa pasta especial
* que é executado no arranque do PowerShell

O perfil (ou melhor, os perfis) serve para personalizar o ambiente:

* acrescentar aliases
* acrescentar funções
* ligar unidades
* ...

## Os diferentes tipos de perfil

No ponto anterior, referi vários perfis. Com efeito, existe um perfil para cada anfitrião (host):

* Windows PowerShell
* PowerShell (core)

Mas há também um perfil que se aplica a todos os anfitriões.

Tal como para os perfis de anfitrião, existe um perfil para todos os utilizadores de uma máquina ou para o utilizador atual.

Em resumo, um perfil aplica-se:

* ao anfitrião atualmente em uso (CurrentHost) ou a todos os anfitriões (AllHosts)
* ao utilizador atualmente com sessão iniciada (CurrentUser) ou a todos os utilizadores (AllUsers)

As combinações possíveis são, portanto:

```
* AllUsers, AllHosts
* AllUsers, CurrentHost
* CurrentUser, AllHosts
* CurrentUser, CurrentHost
```

A ordem acima não é por acaso: é a ordem pela qual os perfis são carregados no arranque de uma consola.

Para aceder a estes diferentes perfis, usa-se a variável $PROFILE da seguinte forma:

```
* AllUsers, AllHosts       => $PROFILE.AllUsersAllHosts
* AllUsers, CurrentHost    => $PROFILE.AllUsersCurrentHost
* CurrentUser, AllHosts    => $PROFILE.CurrentUserAllHosts
* CurrentUser, CurrentHost => $PROFILE.CurrentUserCurrentHost
```

Por defeito, quando falamos da variável $PROFILE, referimo-nos a $PROFILE.CurrentUserCurrentHost

Cada combinação está guardada numa pasta específica (no caso do Windows PowerShell e do PowerShell Core):

```
* $PROFILE.AllUsersAllHosts       => $PSHOME\Profile.ps1
* $PROFILE.AllUsersCurrentHost    => $PSHOME\Microsoft.PowerShell_profile.ps1
* $PROFILE.CurrentUserAllHosts    => $Home\[My]Documents\PowerShell\Profile.ps1
* $PROFILE.CurrentUserCurrentHost => $Home\[My]Documents\PowerShell\Microsoft.PowerShell_profile.ps1

```
> $PSHOME refere-se à pasta de instalação do PowerShell: C:\Windows\System32\WindowsPowerShell\v1.0
para o Windows PowerShell, C:\Program Files\PowerShell\7-preview para o PowerShell Core.

Nos outros ambientes (ISE, VSCode) os caminhos são os mesmos, mas os nomes dos ficheiros podem ser diferentes.

## Como criar um perfil?

O primeiro passo é verificar se já existe um ficheiro de perfil

```
Test-Path -Path $PROFILE
False
```

Se o resultado for `False`, basta criar o ficheiro

```
New-Item -ItemType File -path $PROFILE -force
```

Depois, edite-o com qualquer editor de texto (notepad, notepad++, VSCode)

```
notepad $PROFILE
```

## Então o que se coloca num perfil?

Como vimos, o perfil PowerShell é um script como os outros. Podemos, portanto, colocar lá tudo o que pode estar num script "normal".

Por exemplo, no perfil `$PROFILE.AllUsersAllHosts` da minha máquina tenho esta função

```
#region <Admin or Not>
function IsAdmin
{
    $CurrentUser =
    [System.Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object System.Security.principal.windowsprincipal($CurrentUser)
    $principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Personalized greeting
#
if (isAdmin)
{
    $ElevationMode = 'Privilegiado'
    $host.UI.RawUI.BackGroundColor = 'DarkRed'
    Clear-Host
}
else
{
    $ElevationMode = 'Não privilegiado'
    #$host.UI.RawUI.BackGroundColor = 'DarkMagenta'
    Clear-Host
}

$CurrentUser =
[System.Security.Principal.WindowsIdentity]::GetCurrent()

Write-Host '+---------------------------------------------------+'
Write-Host ("+- Olá {0} " -f ($CurrentUser.Name).split('\')[1])
Write-Host '+---------------------------------------------------+'
#endregion <Admin or Not>
```

Esta função mostra no título da janela se a consola foi aberta como administrador

![Image description](https://dev-to-uploads.s3.amazonaws.com/uploads/articles/sdxtkjqcfsseg4sd2l7d.png)

ou como utilizador normal

![Image description](https://dev-to-uploads.s3.amazonaws.com/uploads/articles/hw8pypm3b8sddnbqz87f.png)

Tenho também uma função de instalação de módulos

```
$private:AutoLoad = @{
    Modules = @(
        'Plaster',
        'Psake',
        'PSDepend',
        'PSDeploy'
    )
}

Write-Host "=> loading modules from AllUsersAllHosts"
Foreach ($private:M in $AutoLoad.Modules)
{
    if (!(Get-Module -ListAvailable -Name $m))
    {
        Write-Warning "$($m) not found => installation launch "
        Install-Module -Name $m -AllowClobber -Force -ErrorAction SilentlyContinue -Scope CurrentUser
    }
}
```

São módulos que uso para compilar os meus builds quando programo.

Para mais exemplos de perfis, pode fazer uma pesquisa na internet.
