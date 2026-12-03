---
title: "Variable scope"
description: "Global, local, script, private and numbered scopes in PowerShell, with examples, including the special case of variables in modules."
date: 2019-07-18
lang: "en"
tags: ["PowerShell", "Variables"]
translationKey: "la-portee-des-variables-3ppd"
---

*Originally published on [dev.to](https://dev.to/frpsug/la-portee-des-variables-3ppd) (in French).*

# Variable scope in PowerShell

Several scopes are available for using variables, depending on what you need.

A few basic rules:

* An element you add to a scope is visible in the scope where it was created and in any child scope, unless you explicitly make it private.
* If you create an element in a scope and that element shares its name with an element in another scope, the original element may be hidden under the new one. But it is not replaced or modified.

**Be careful: at the end of the article we will look at a special case that occurs with PowerShell modules.**

## Global

Variables of this type are declared as follows:

```powershell
$global:MaVariable
```

Variables defined in this scope are visible to **ALL** scripts running at that time, but also **after their execution has ended**.

Let's take a script that only defines a global variable ``MaVariable``

```powershell
$Global:MaVariable = "My credit card number :-) "
```

Now let's run a second script with a function that reads this variable (note that the previous script has finished)

```powershell
function DoSomething {
    Clear-Host
    Write-Output "I am in DoSomething!"
    Write-output $Global:MaVariable
}

DoSomething
```

The result is

```powershell
I am in DoSomething!
My credit card number :-)
```

This variable keeps existing for as long as you do not exit the PowerShell session in which you created it.

For example, the variables present when PowerShell starts, such as automatic variables and preference variables, are in this scope so that they can be used everywhere.

## Local

The Local scope is the default scope: a variable without a modifier is created or referenced in the Local scope.
Variables that do not specify a modifier, and those that specify the Local or Private modifier, are considered local variables.

You will find an example in the next point, about the **Script scope**.

## Script

Variables of this type are declared as follows:

```powershell
$script:MaVariable
```

This is a scope created when a script runs, and it disappears when the script's execution ends.

Variables defined in this scope are only visible within the script, and only while it is running.

```powershell
function DoSomething {
    $Script:MaVariable = "Created in the script scope"
    $MaVariable1 = "Created in the function scope"
    Clear-Host
    Write-Output "I am in the function"
    $Script:MaVariable
    $MaVariable1
}

DoSomething

Write-Output "I am in the script"
$Script:MaVariable
$MaVariable1
```

The result is

```powershell
I am in the function
Created in the script scope
Created in the function scope
I am in the script
Created in the script scope
```

The variable ```$MaVariable1``` is local to the function ```DoSomething```, so it is not visible in the script scope, unlike the variable ```$Script:MaVariable```.

## Private

```powershell
$private:MaVariable
```

Elements in the private scope cannot be seen outside the current scope. You can use a private scope to create a private version of an element with the same name in another scope.

```powershell
$MaVariable = "my email address!"

function DoSomething {
    $Private:MaVariable = "My card number!"

    function DoSomething2 {
        Write-Output "I am in DoSomething2 and MaVariable is $MaVariable"
    }
    DoSomething2
}
DoSomething
```

The result is

```powershell
I am in DoSomething2 and MaVariable is my email address!
```

Because the variable ``$MaVariable`` in the function DoSomething is private, it is not visible in the function DoSomething2, which therefore uses the variable $MaVariable defined at the start of the script in the Local scope.

## Numbered

You can refer to scopes by name or by a number describing the relative position of one scope from another.

Scope 0 represents the current or local scope.

Scope 1 is the immediate parent scope.

Scope 2 is the parent of the parent scope, and so on.

Numbered scopes are useful if you have created many nested scopes.

Take the following script

```powershell
Clear-Host
$x = "testvar"

function fun1{
    Write-Output "Fun1"
    Write-Output "Inheritance lets us get the value of X in function Fun1 => $x"
}

fun1

function fun2{
    Write-Output ""
    Write-Output "Fun2"
    Set-Variable -Name x -Value "testvar2" -Scope 0
    Write-Output "the scope 0 notation changes the value of X in this function => $x"
    Write-Output "The scope 1 notation lets us get the value of the variable in the parent => $((get-variable -Name X -Scope 1).Value)"
}

fun2

function fun3{
    Write-Output ""
    Write-Output "Fun3"
    Set-Variable -Name x -Value "testvar3" -Scope 1
    Write-Output "the scope 1 notation changes the value of X in the parent function => $x"
    Write-Output "The scope 1 notation lets us get the value of the variable in the parent => $((get-variable -Name X -Scope 1).Value)"
}

fun3
```

The result is

```powershell
Fun1
Inheritance lets us get the value of X in function Fun1 => testvar

Fun2
the scope 0 notation changes the value of X in this function => testvar2
The scope 1 notation lets us get the value of the variable in the parent => testvar

Fun3
the scope 1 notation changes the value of X in the parent function => testvar3
The scope 1 notation lets us get the value of the variable in the parent => testvar3
```

## Special case: modules

_________________________________

With modules there is a subtlety about variables in the Script scope.

A script variable defined in a module is accessible from all the functions and scripts that make up the module, but also from the context of the script that created this variable.

This sounds complicated, so let's look at a small example.

Imagine the following module: Demo5_ModuleScope.psm1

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
        Write-Warning -Message 'Variable $PsProcess not found!'
    }
}
```

It is quite simple: it creates a $PsProcess variable in each of the scopes we have seen.

To call this module, let's write a small script: Demo5_ModuleScope.ps1

```powershell
#Import the module Demo5_ModuleScope.psm1

#Define the variable without scope constraint from a function in the module
Set-MrVar

#Check the value of $PsProcess from another function in the same module
Test-MrVarScoping

#Check the value of $PsProcess from the current scope
$PsProcess

#Set the variable in the local scope from a function in the module.
Set-MrVarLocal

#Check the value of $PsProcess from another function in the same module
Test-MrVarScoping

#Check the value of $PsProcess from the current scope
$PsProcess

#Set the variable to the script scope from within a function in the module
Set-MrVarScript

#Check the value of $PsProcess from another function in the same module
Test-MrVarScoping

#Check the value of $PsProcess from the current scope
$PsProcess

#Set the variable in the global scope from a function in the module.
Set-MrVarGlobal

#Check the value of $PsProcess from another function in the same module
Test-MrVarScoping

#Check the value of $PsProcess from the current scope
$PsProcess
```

This script runs each of the scopes in turn to create the $PsProcess variable, and checks whether the variable is visible in the context of the module (psm1) and/or the script (ps1).

In most cases the scope behaves exactly as it should, except for the Script scope.

We start by creating the Script-scope variable

```powershell
Set-MrVarScript
```

Then we test the value of this variable from the Test-MrVarScoping function, so we are in the context of the module

```powershell
PS > Test-MrVarScoping

Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    599      27    65608      74188       0,83   1580   2 powershell
    783      41   135132     133900       6,59   9564   2 powershell
```

Logically we get a result, since the variable is in the Script scope and the Test-MrVarScoping function is in the same file.

Let's try the same thing in the context of the script Demo5_ModuleScope.ps1

```powershell
PS > $PsProcess

Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    599      27    65608      74188       0,83   1580   2 Powershell
    783      41   135132     133900       6,63   9564   2 Powershell
```

Surprising :-)

Indeed, even though it is defined as a script variable in the module, the $PsProcess variable is also available in the context of the ps1 script that uses this module.

I hope this has taught you a bit more about the notion of variable scope in PowerShell.
