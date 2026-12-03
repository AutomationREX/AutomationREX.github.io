---
title: "O âmbito das variáveis"
description: "Âmbitos global, local, de script, privado e numerado no PowerShell, com exemplos, incluindo o caso especial das variáveis em módulos."
date: 2019-07-18
lang: "pt-pt"
tags: ["PowerShell", "Variables"]
translationKey: "la-portee-des-variables-3ppd"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/la-portee-des-variables-3ppd) (em francês).*

# O âmbito das variáveis em PowerShell

Existem vários âmbitos para usar variáveis, consoante a necessidade.

Algumas regras de base:

* Um elemento que incluímos num âmbito é visível no âmbito onde foi criado e em qualquer âmbito filho, a menos que o tornemos explicitamente privado.
* Se criarmos um elemento num âmbito e esse elemento partilhar o nome com um elemento de outro âmbito, o elemento original pode ficar oculto sob o novo. Mas não é substituído nem modificado.

**Atenção: no fim do artigo falaremos de um caso particular que surge nos módulos PowerShell.**

## Global

As variáveis deste tipo declaram-se da seguinte forma:

```powershell
$global:MaVariable
```

As variáveis definidas neste âmbito são visíveis em **TODOS** os scripts que estão a ser executados nesse momento, mas também **depois do fim da sua execução**.

Tomemos um script que apenas define uma variável global ``MaVariable``

```powershell
$Global:MaVariable = "O meu número de cartão bancário :-) "
```

Executemos depois um segundo script com uma função que lê esta variável (note-se que o script anterior já terminou)

```powershell
function DoSomething {
    Clear-Host
    Write-Output "Estou em DoSomething!"
    Write-output $Global:MaVariable
}

DoSomething
```

O resultado é

```powershell
Estou em DoSomething!
O meu número de cartão bancário :-)
```

Esta variável continua a existir enquanto não sair da sessão PowerShell em que a criou.

Por exemplo, as variáveis presentes no arranque do PowerShell, como as variáveis automáticas e as variáveis de preferência, estão neste âmbito para poderem ser usadas em qualquer lado.

## Local

O âmbito Local é o âmbito por defeito: uma variável sem modificador é criada ou referenciada no âmbito Local.
São consideradas variáveis locais as que não indicam modificador e as que indicam o modificador Local ou Private.

Encontrará um exemplo no ponto seguinte, sobre o **âmbito Script**.

## Script

As variáveis deste tipo declaram-se da seguinte forma:

```powershell
$script:MaVariable
```

É um âmbito criado durante a execução de um script, e que desaparece no fim da execução desse script.

As variáveis definidas neste âmbito só são visíveis dentro do script e apenas enquanto ele estiver a ser executado.

```powershell
function DoSomething {
    $Script:MaVariable = "Criada no âmbito script"
    $MaVariable1 = "Criada no âmbito da função"
    Clear-Host
    Write-Output "Estou na função"
    $Script:MaVariable
    $MaVariable1
}

DoSomething

Write-Output "Estou no script"
$Script:MaVariable
$MaVariable1
```

O resultado é

```powershell
Estou na função
Criada no âmbito script
Criada no âmbito da função
Estou no script
Criada no âmbito script
```

A variável ```$MaVariable1``` é local à função ```DoSomething```, por isso não é visível no âmbito do script, ao contrário da variável ```$Script:MaVariable```.

## Privado

```powershell
$private:MaVariable
```

Os elementos no âmbito privado não podem ser vistos fora do âmbito atual. Pode usar um âmbito privado para criar uma versão privada de um elemento com o mesmo nome noutro âmbito.

```powershell
$MaVariable = "o meu endereço de email!"

function DoSomething {
    $Private:MaVariable = "O meu número de cartão!"

    function DoSomething2 {
        Write-Output "estou em DoSomething2 e MaVariable vale $MaVariable"
    }
    DoSomething2
}
DoSomething
```

O resultado é

```powershell
estou em DoSomething2 e MaVariable vale o meu endereço de email!
```

Como a variável ``$MaVariable`` na função DoSomething é privada, não é visível na função DoSomething2, que por isso usa a variável $MaVariable definida no início do script no âmbito Local.

## Numerado

Pode referir-se aos âmbitos pelo nome ou por um número que descreve a posição relativa de um âmbito em relação a outro.

O âmbito 0 representa o âmbito atual ou local.

O âmbito 1 indica o âmbito pai imediato.

O âmbito 2 indica o pai do âmbito pai, e assim sucessivamente.

Os âmbitos numerados são úteis se tiver criado muitos âmbitos recursivos.

Considere o script seguinte

```powershell
Clear-Host
$x = "testvar"

function fun1{
    Write-Output "Fun1"
    Write-Output "A herança permite obter o valor de X na função Fun1 => $x"
}

fun1

function fun2{
    Write-Output ""
    Write-Output "Fun2"
    Set-Variable -Name x -Value "testvar2" -Scope 0
    Write-Output "a notação scope 0 altera o valor de X nesta função => $x"
    Write-Output "A notação Scope 1 permite obter o valor da variável no pai => $((get-variable -Name X -Scope 1).Value)"
}

fun2

function fun3{
    Write-Output ""
    Write-Output "Fun3"
    Set-Variable -Name x -Value "testvar3" -Scope 1
    Write-Output "a notação scope 1 altera o valor de X na função pai => $x"
    Write-Output "A notação Scope 1 permite obter o valor da variável no pai => $((get-variable -Name X -Scope 1).Value)"
}

fun3
```

O resultado é o seguinte

```powershell
Fun1
A herança permite obter o valor de X na função Fun1 => testvar

Fun2
a notação scope 0 altera o valor de X nesta função => testvar2
A notação Scope 1 permite obter o valor da variável no pai => testvar

Fun3
a notação scope 1 altera o valor de X na função pai => testvar3
A notação Scope 1 permite obter o valor da variável no pai => testvar3
```

## Caso particular: os módulos

_________________________________

Nos módulos há uma subtileza com as variáveis do âmbito Script.

Uma variável de script definida num módulo é acessível por todas as funções e scripts que compõem o módulo, mas também a partir do contexto do script que criou esta variável.

Parece complicado, por isso vejamos um pequeno exemplo.

Imagine o módulo seguinte: Demo5_ModuleScope.psm1

```powershell
function Set-MrVar {
    $PsProcess = Get-Process -Name PowerShell
}
function Set-MrVarLocal {
    $Local:PsProcess = Get-Process -Name PowerShell
}
function Set-MrVarScript {
    $Script:PsProcess = Get-Process -Name PowerShell
}
function Set-MrVarGlobal {
    $Global:PsProcess = Get-Process -Name PowerShell
}
function Test-MrVarScoping {
    if ($PsProcess) {
        Write-Output $PsProcess
    }
    else {
        Write-Warning -Message 'Variável $PsProcess não encontrada!'
    }
}
```

É bastante simples: cria uma variável $PsProcess em cada um dos âmbitos que vimos.

Para chamar este módulo, façamos um pequeno script: Demo5_ModuleScope.ps1

```powershell
#Importar o módulo Demo5_ModuleScope.psm1

#Definir a variável sem restrição de âmbito numa função do módulo
Set-MrVar

#Verificar o valor de $PsProcess a partir de outra função do mesmo módulo
Test-MrVarScoping

#Verificar o valor de $PsProcess a partir do âmbito atual
$PsProcess

#Definir a variável no âmbito local a partir de uma função do módulo.
Set-MrVarLocal

#Verificar o valor de $PsProcess a partir de outra função do mesmo módulo
Test-MrVarScoping

#Verificar o valor de $PsProcess a partir do âmbito atual
$PsProcess

#Definir a variável no âmbito script a partir de uma função do módulo
Set-MrVarScript

#Verificar o valor de $PsProcess a partir de outra função do mesmo módulo
Test-MrVarScoping

#Verificar o valor de $PsProcess a partir do âmbito atual
$PsProcess

#Definir a variável no âmbito global a partir de uma função do módulo.
Set-MrVarGlobal

#Verificar o valor de $PsProcess a partir de outra função do mesmo módulo
Test-MrVarScoping

#Verificar o valor de $PsProcess a partir do âmbito atual
$PsProcess
```

Este script executa, uma a uma, a criação da variável $PsProcess em cada âmbito, e verifica se a variável é visível no contexto do módulo (psm1) e/ou do script (ps1).

Na maioria dos casos o âmbito comporta-se exatamente como deveria, exceto o âmbito Script.

Começamos por instanciar a variável de âmbito Script

```powershell
Set-MrVarScript
```

Depois testamos o valor desta variável a partir da função Test-MrVarScoping, ou seja, no contexto do módulo

```powershell
PS > Test-MrVarScoping

Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    599      27    65608      74188       0,83   1580   2 powershell
    783      41   135132     133900       6,59   9564   2 powershell
```

Logicamente, obtemos um resultado, uma vez que a variável está no âmbito Script e a função Test-MrVarScoping está no mesmo ficheiro.

Tentemos o mesmo no contexto do script Demo5_ModuleScope.ps1

```powershell
PS > $PsProcess

Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    599      27    65608      74188       0,83   1580   2 Powershell
    783      41   135132     133900       6,63   9564   2 Powershell
```

Surpreendente :-)

Efetivamente, embora definida como variável de script no módulo, a variável $PsProcess também está disponível no contexto do script ps1 que usa este módulo.

Espero ter-lhe ensinado um pouco mais sobre esta noção de âmbito de variáveis em PowerShell.
