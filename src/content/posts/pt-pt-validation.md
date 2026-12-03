---
title: "A validação dos parâmetros numa função PowerShell"
description: "Usar os atributos de validação de parâmetros do PowerShell para verificar as entradas de uma função, em vez de testes manuais."
date: 2022-04-21
lang: "pt-pt"
tags: ["PowerShell", "Scripting", "Boas práticas"]
translationKey: "validation-powershell"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/la-validation-des-parametres-dans-une-fonction-powershell-gf3) (em francês).*

Neste artigo vamos falar de uma funcionalidade do PowerShell: a validação dos parâmetros.

O seu objetivo, como o nome indica, é verificar que o valor passado a um parâmetro de uma função é o que esperamos.

Ao longo deste artigo, usaremos o seguinte script como fio condutor.

```powershell
function Do-SomeThing {
    [CmdletBinding()]
    param (
        [String[]]$ComputerName,
        [Int]$Age
    )

    begin {
        # O valor de ComputerName não pode ser nulo nem vazio
        if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
            throw "O valor de ComputerName não pode ser vazio nem nulo"
        }
        # Verificar que o nome do computador não ultrapassa 13 caracteres
        If ($ComputerName.Length -gt 13) {
            Throw "O nome do computador não pode ultrapassar 13 caracteres"
        }

        # A idade do computador deve estar entre 5 e 10 anos
        if (!(($Age -gt 5) -and ($Age -lt 10))) {
            throw "A idade deve estar entre 5 e 10 anos"
        }

    }

    process {
    }

    end {
    }
}

```

## [ValidateNotNullOrEmpty()] e [ValidateNotNull()]

`ValidateNotNull`: verifica apenas se o valor passado ao parâmetro é nulo. Continua a aceitar uma cadeia vazia.

`ValidateNotNullOrEmpty`: verifica também se o valor é nulo, ou uma cadeia ou uma coleção vazia.

No nosso exemplo, podemos substituir o teste seguinte

```powershell
if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
    throw "O valor de ComputerName não pode ser vazio nem nulo"
}
```

apenas alterando a declaração da variável `$ComputerName`

```powershell
Param (
    [ValidateNotNullOrEmpty()]
    [String[]]$ComputerName
)
```

## [ValidateLength()]

Esta validação define um tamanho mínimo e máximo esperado para um parâmetro.

No nosso exemplo, queremos que o parâmetro `ComputerName` tenha no mínimo 1 carácter e no máximo 13 caracteres.

Podemos então substituir o teste

```powershell
    If ($ComputerName.Length -gt 13) {
        Throw "O nome do computador não pode ultrapassar 13 caracteres"
    }
```

pela seguinte declaração de parâmetro

```powershell
Param (
    [ValidateLength(1,13)]
    [String[]]$ComputerName
)
```

Mas espere! Já tínhamos alterado a declaração deste parâmetro para acrescentar `[ValidateNotNullOrEmpty()]`?

Efetivamente, as validações dos parâmetros podem ser combinadas.
No nosso caso, declaramos o parâmetro desta forma:

```powershell
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [String[]]$ComputerName
    )
```

`ComputerName` não pode ser nulo nem vazio, e deve ter entre 1 e 13 caracteres.

## [ValidateRange()]

É, de certa forma, o equivalente de [ValidateLength()] para os números.
Tal como [ValidateLength()], permite definir um valor mínimo e máximo que um parâmetro pode tomar.

No nosso exemplo, a idade do computador deve estar entre 5 e 10 anos.
Tínhamos o seguinte teste:

```powershell
    if (!(($Age -gt 5) -and ($Age -lt 10))) {
        throw "A idade deve estar entre 5 e 10 anos"
    }
```

Podemos então substituir este teste por:

```powershell
param (
    [ValidateRange(5,10)]
    [int]$Age
    )
```

## [ValidateCount()]

Tal como ValidateRange(), define o número mínimo e máximo de objetos que uma coleção passada como parâmetro pode conter.

```powershell
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [ValidateCount(1,3)]
        [String[]]$ComputerName
    )
```

No nosso exemplo, o parâmetro `ComputerName` não pode ser nulo nem vazio, deve ter entre 1 e 13 caracteres, e só podemos passar de 1 a 3 objetos na coleção.

## [ValidateSet()]

Esta validação permite indicar uma lista de respostas possíveis para o valor do parâmetro.

Pode ser tornada sensível a maiúsculas e minúsculas, definindo `ignorecase` como `$False` no final da declaração.

O teste de validação seguinte

```powershell
        # Certificar que o valor é um dos que queremos
        if("SIEGE","AGENCE","STOCK" -notcontains $Site) {
            throw "O site deve ser SIEGE, AGENCE ou STOCK"
        }
```

pode ser substituído pela declaração da variável `Site` seguinte

```powershell
    param (
        [ValidateSet("SIEGE","AGENCE","STOCK",ignorecase=$true)]
        [String]$Site
    )
```

No nosso exemplo, o parâmetro só pode tomar um dos 3 valores definidos.

Também tornámos a verificação indiferente a maiúsculas e minúsculas, por isso SIEGE, Siege e sieGE são todos valores corretos.

## [ValidatePattern()]

Permite usar uma expressão regular (REGEX) antes de testar o valor de um parâmetro.

No nosso script, tínhamos o seguinte teste:

```powershell
        # Verificar se o ComputerName corresponde à nomenclatura da empresa
        if ($ComputerName -notmatch "^SRV-\D{6}\d{3}$") {
            Throw "O ComputerName deve ter a forma SRV-LETRAS(6)ALGARISMOS(3)"
        }
```

Queremos garantir que o parâmetro `ComputerName` é sempre uma cadeia que começa por SRV-, seguido de 6 letras e de 3 algarismos.

Podemos substituir este teste pela validação:

```powershell
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [ValidateCount(1,3)]
        [ValidatePattern('^SRV-\D{6}\d{3}$')]
        [String[]]$ComputerName
    )
```

## [ValidateScript()]

Esta validação executa um script para validar o valor do parâmetro.

O nosso teste que verifica a existência de um caminho e que este é uma pasta

```powershell
        # Verificar se o caminho passado como parâmetro existe e é uma pasta
        IF (!(Test-Path $Path -PathType 'Container'))
        {
            Throw "$($Path) não é uma pasta válida"
        }
```

pode ser substituído pela validação seguinte

```powershell
    param (
        [ValidateScript(
            {IF (!(Test-Path -Path $_)) {
                Throw "$($Path) não é uma pasta válida"
            } else {
                $true
            }
            }
        )]
        [String]$Path
    )
```

Como pode imaginar, o script pode ser bem mais complicado do que um simples teste como este.

## Conclusão

Para concluir, podemos comparar simplesmente as duas versões do script.

O script original

```powershell
function Do-SomeThing {
    [CmdletBinding()]
    param (
        [String[]]$ComputerName,
        [Int]$Age
    )

    begin {
        # O valor de ComputerName não pode ser nulo nem vazio
        if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
            throw "O valor de ComputerName não pode ser vazio nem nulo"
        }
        # Verificar que o nome do computador não ultrapassa 13 caracteres
        If ($ComputerName.Length -gt 13) {
            Throw "O nome do computador não pode ultrapassar 13 caracteres"
        }

        # A idade do computador deve estar entre 5 e 10 anos
        if (!(($Age -gt 5) -and ($Age -lt 10))) {
            throw "A idade deve estar entre 5 e 10 anos"
        }

    }

    process {
    }

    end {
    }
}
```

O script final

```powershell
function Do-SomeThing {
    [CmdletBinding()]
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [ValidateCount(1,3)]
        [ValidatePattern('^SRV-\D{6}\d{3}$')]
        [String[]]$ComputerName,
        [ValidateScript({IF (!(Test-Path -Path $_)) {
            Throw "$($Path) não é uma pasta válida"
        } else {
            $true
        }
        })]
        [String]$Path,
        [ValidateSet("SIEGE","AGENCE","STOCK",ignorecase=$true)]
        [String]$Site,
        [ValidateRange(5,10)]
        [int]$Age
    )

    begin {
    }

    process {
    }

    end {
    }
}
```

Vê-se claramente que reduzimos o código necessário para validar os parâmetros, o que torna o script mais simples de compreender.
