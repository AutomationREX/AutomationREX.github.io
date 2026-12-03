---
title: "Usar conjuntos de parâmetros para simplificar os comandos PowerShell"
description: "Como dar a uma função PowerShell duas formas de ser chamada, mutuamente exclusivas, e como partilhar um parâmetro entre elas."
date: 2022-04-21
lang: "pt-pt"
tags: ["PowerShell"]
translationKey: "utiliser-des-jeux-de-parametres-pour-simplifier-les-commandes-powershell-4aod"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/utiliser-des-jeux-de-parametres-pour-simplifier-les-commandes-powershell-4aod) (em francês).*

## Definição

Os conjuntos de parâmetros permitem definir um grupo de parâmetros que uma função deve usar em conjunto.

Por exemplo, permitem dar à mesma função dois parâmetros de entrada diferentes. Neste artigo vamos ver como fazer, por exemplo, uma função New-MyADUser que recebe como parâmetro um conjunto de nomes ou um ficheiro.

## Função com utilizadores como entrada

Esta função é bastante básica. Recebe como parâmetro de entrada uma lista de nomes de utilizador a criar.

```powershell
function New-MyADUser {
    param (
        [System.String[]]$UserName
    )

    foreach($User in $UserName) {
        New-ADUser -Name $User -GivenName ($User.Split(".")[0]) -Surname ($User.Split(".")[1])
    }

}
```

Depois posso lançar a criação dos meus utilizadores

```powershell
New-MyADUser -UserName "Utilisateur1.Test","Utilisateur2.Test","Utilisateur3.Test"
```

## Função com um ficheiro como entrada

Neste caso, retomamos a mesma função, mas com a lista de nomes num ficheiro CSV como entrada.

```powershell
function New-MyADUser {
    param (
        [System.String]$FileName
    )

    $UserName = Import-Csv -Path $FileName

    foreach ($User in $UserName) {
        New-ADUser -name $User.UserName -GivenName ($User.UserName.Split(".")[0]) -Surname ($User.UserName.Split(".")[1])
    }

}
```

Depois posso lançar a criação dos meus utilizadores

```powershell
New-MyADUser -FileName '.\Utiliser les Parameter Sets\Utilisateurs.csv'
```

Temos agora duas funções diferentes que fazem sensivelmente a mesma coisa: criar utilizadores no Active Directory.

É aqui que entram os conjuntos de parâmetros. Vamos ver isso já a seguir :-)

## Função com um ficheiro ou um utilizador como entrada

### ParameterSetName

O objetivo é combinar estas duas funções numa só, que aceite os dois tipos de parâmetro.

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName='ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.String]$FileName
    )
}
```

Primeiro passo: combino os dois parâmetros, atribuindo a cada um um nome de conjunto de parâmetros (ParameterSetName).

Para isso, deve ter reparado na adição de `CmdletBinding`. Para poder usar a palavra-chave `ParameterSetName`, é preciso usar uma função avançada.

É preciso dar nomes diferentes aos dois conjuntos de parâmetros, para os podermos distinguir mais tarde.

Se executar

```powershell
▶ Get-Command -Name New-MyADUser -Syntax

New-MyADUser [-UserName <string[]>] [<CommonParameters>]
New-MyADUser [-FileName <string>] [<CommonParameters>]
```

Vê-se que a função pode ser chamada de duas formas, com `UserName` ou com `FileName`. As duas são mutuamente exclusivas, ou seja, não posso fazer isto:

```powershell
▶ New-MyADUser -UserName $UserName -FileName $FileName

New-MyADUser : Parameter set cannot be resolved using the specified named parameters.
At line:1 char:1
+ New-MyADUser -UserName $UserName -FileName $FileName
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : InvalidArgument: (:) [New-MyADUser], ParameterBindingException
    + FullyQualifiedErrorId : AmbiguousParameterSet,New-MyADUser
```

O comando não consegue determinar qual o conjunto de parâmetros a executar.

Agora que a função pode ser chamada com os dois tipos de parâmetro, como tratar cada um deles dentro da função?

### $PSCmdlet.ParameterSetName

Esta linha permite obter o nome do conjunto de parâmetros utilizado, `ByUserName` ou `ByFileName` no nosso caso, e assim fazer um tratamento diferente consoante o parâmetro passado à função.

Acrescentemos esta linha à nossa função

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName='ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.String]$FileName
    )

    $PSCmdlet.ParameterSetName
}
```

Se executar `New-MyADUser -Username "Utilisateur.Test"`

o resultado será

```powershell
New-MyADUser -UserName "Utilisateur.test"

ByUserName
```

Se executar `New-MyADUser -FileName ".\Utiliser les Parameter Sets\Utilisateurs.csv"`

o resultado será

```powershell
▶ New-MyADUser -FileName ".\Utiliser les Parameter Sets\Utilisateurs.csv"

ByFileName
```

Efetivamente, o parâmetro `UserName` pertence ao conjunto `ByUserName` e `FileName` pertence ao conjunto `ByFileName`.

Ou seja, já sabemos distinguir os dois casos com `$PSCmdlet.ParameterSetName`. Falta apenas fazer o tratamento adequado a cada caso.

Para isso, basta acrescentar um comando `switch` à função e copiar para lá o conteúdo das nossas duas funções anteriores

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName='ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.IO.DirectoryInfo]$FileName
    )

    switch ($PSCmdlet.ParameterSetName) {
        "ByUserName" {
            $PSCmdlet.ParameterSetName
            foreach ($User in $UserName) {
                New-ADUser -name $User -GivenName ($User.Split(".")[0]) -Surname ($User.Split(".")[1])
            }
         }
        "ByFileName" {
            $PSCmdlet.ParameterSetName
            $UserName = Import-Csv -Path $FileName
            foreach ($User in $UserName) {
                New-ADUser -name $User.UserName -GivenName ($User.UserName.Split(".")[0]) -Surname ($User.UserName.Split(".")[1])
            }
         }
    }
}
```

> Esta função poderia ainda ser simplificada, mas isso não é o objetivo deste artigo

É assim que se usam os conjuntos de parâmetros.

Se tiver perguntas ou ...

Espere! Tenho a certeza de que já está a pensar numa!

Sim, sim!

A famosa pergunta: como faço se um parâmetro tiver de pertencer aos dois conjuntos de parâmetros ao mesmo tempo?

Vamos tentar responder ;-)

### Um parâmetro em vários conjuntos de parâmetros

A abordagem mais lógica, depois de se perceber o princípio, seria escrever

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName = 'ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByUserName')]
        [System.String]$Password,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.IO.DirectoryInfo]$FileName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.String]$Password
    )
}
```

mas a execução deste código devolve o erro

```powershell
Duplicate parameter $Password in parameter list.
    + CategoryInfo          : ParserError: (:) [], ParentContainsErrorRecordException
    + FullyQualifiedErrorId : DuplicateFormalParameter
```

Portanto, não se pode usar duas vezes o mesmo nome de parâmetro!

Pois bem! Não posso definir dois parâmetros idênticos em dois conjuntos de parâmetros distintos, mas posso definir um parâmetro que esteja disponível nos dois conjuntos?

E se tentássemos isto?

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName = 'ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.IO.DirectoryInfo]$FileName,

        [Parameter(ParameterSetName = 'ByUserName')]
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.String]$Password
    )
}
```

A execução deste código já não devolve erro: um bom sinal!

Vejamos agora a sintaxe da função

```powershell
Get-Command -Name New-MyADUser -Syntax

New-MyADUser [-UserName <string[]>] [-Password <string>] [<CommonParameters>]
New-MyADUser [-FileName <DirectoryInfo>] [-Password <string>] [<CommonParameters>]
```

O parâmetro `password` aparece de facto nos dois conjuntos: VITÓRIA!

Extrapolando um pouco, pode imaginar-se uma função com vários conjuntos de parâmetros. É evidente que colocar um parâmetro em todos os conjuntos desta forma se tornaria complicado.

Então, para simplificar, porque não o colocar em nenhum!

```powershell
function New-MyADUser {
    [CmdletBinding(DefaultParameterSetName = "ByUserName")]
    param (
        [Parameter(ParameterSetName = 'ByUserName')]
        [System.String[]]$UserName,
        [Parameter(ParameterSetName = 'ByFileName')]
        [System.IO.DirectoryInfo]$FileName,

        [System.String]$Password
    )
}
```

O resultado é o seguinte:

```powershell
Get-Command -Name New-MyADUser -Syntax


New-MyADUser [-UserName <string[]>] [-Password <string>] [<CommonParameters>]

New-MyADUser [-FileName <DirectoryInfo>] [-Password <string>] [<CommonParameters>]
```

O parâmetro `password` continua a pertencer aos dois conjuntos de parâmetros.

Basta, portanto, não atribuir um parâmetro a **nenhum** conjunto de parâmetros para que ele fique **comum a TODOS** os conjuntos.

## Conclusão

Neste artigo vimos:

- O que é um conjunto de parâmetros
- Para que serve um conjunto de parâmetros
- Como atribuir um parâmetro a vários conjuntos de parâmetros
- Como atribuir um parâmetro a todos os conjuntos de parâmetros

Se tiver perguntas, se me enganei em algum ponto ou simplesmente quiser trocar ideias, não hesite em contactar-me nas redes sociais.
