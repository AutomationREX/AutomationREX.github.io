---
title: "Using parameter sets to simplify PowerShell commands"
description: "How to give a PowerShell function two mutually exclusive ways of being called, and how to share a parameter between them."
date: 2022-04-21
lang: "en"
tags: ["PowerShell"]
translationKey: "utiliser-des-jeux-de-parametres-pour-simplifier-les-commandes-powershell-4aod"
---

*Originally published on [dev.to](https://dev.to/frpsug/utiliser-des-jeux-de-parametres-pour-simplifier-les-commandes-powershell-4aod) (in French).*

## Definition

Parameter sets let you define a group of parameters that a function must use together.

For example, they let you give the same function two different input parameters. In this article we will see how to write, for example, a New-MyADUser function that takes either a list of names or a file.

## Function with a user name as input

This function is quite basic. It takes a list of user names to create as its input parameter.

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

Then I can create my users

```powershell
New-MyADUser -UserName "Utilisateur1.Test","Utilisateur2.Test","Utilisateur3.Test"
```

## Function with a file as input

In this case we take the same function, but with the list of names in a CSV file as its input.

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

Then I can create my users

```powershell
New-MyADUser -FileName '.\Utiliser les Parameter Sets\Utilisateurs.csv'
```

So now we have two different functions that do roughly the same thing: create users in Active Directory.

This is where parameter sets come in. We are going to see that right away :-)

## Function with either a file or a user as input

### ParameterSetName

The goal is to combine these two functions into one that accepts both types of input.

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

First step: I combine the two parameters by assigning each one a parameter set name (ParameterSetName).

To do this, you may have noticed the addition of `CmdletBinding`. To use the `ParameterSetName` keyword you need an advanced function.

Each parameter set needs a different name so that we can tell them apart later.

If I run

```powershell
▶ Get-Command -Name New-MyADUser -Syntax

New-MyADUser [-UserName <string[]>] [<CommonParameters>]
New-MyADUser [-FileName <string>] [<CommonParameters>]
```

We can see that the function can be called in two ways, with `UserName` or with `FileName`. The two are mutually exclusive, which means I cannot do this:

```powershell
▶ New-MyADUser -UserName $UserName -FileName $FileName

New-MyADUser : Parameter set cannot be resolved using the specified named parameters.
At line:1 char:1
+ New-MyADUser -UserName $UserName -FileName $FileName
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : InvalidArgument: (:) [New-MyADUser], ParameterBindingException
    + FullyQualifiedErrorId : AmbiguousParameterSet,New-MyADUser
```

The command cannot determine which parameter set it should use.

Now that the function can be called with both types of parameter, how do we handle each one inside the function?

### $PSCmdlet.ParameterSetName

This line lets us retrieve the name of the parameter set in use, `ByUserName` or `ByFileName` in our case, and so process each case differently depending on the parameter passed to the function.

Let's add this line to our function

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

If I run `New-MyADUser -Username "Utilisateur.Test"`

the result will be

```powershell
New-MyADUser -UserName "Utilisateur.test"

ByUserName
```

If I run `New-MyADUser -FileName ".\Utiliser les Parameter Sets\Utilisateurs.csv"`

the result will be

```powershell
▶ New-MyADUser -FileName ".\Utiliser les Parameter Sets\Utilisateurs.csv"

ByFileName
```

Indeed, the `UserName` parameter belongs to the `ByUserName` parameter set, and `FileName` belongs to the `ByFileName` parameter set.

So now we can tell the two cases apart using `$PSCmdlet.ParameterSetName`. All that is left is to do the appropriate processing for each case.

To do that, we simply add a `switch` statement to our function and copy the contents of our two previous functions into it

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

> This function could be simplified further, but that is not the purpose of this article.

That is how to use parameter sets.

If you have questions or ...

Wait! I am sure you are already wondering about one thing!

Yes! Yes!

You know the famous question: how do I handle a parameter that must belong to both parameter sets at the same time?

Let's try to answer it ;-)

### A parameter in several parameter sets

The most logical approach, once you have understood the principle, would be to write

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

but running this code returns the error

```powershell
Duplicate parameter $Password in parameter list.
    + CategoryInfo          : ParserError: (:) [], ParentContainsErrorRecordException
    + FullyQualifiedErrorId : DuplicateFormalParameter
```

So you cannot use the same parameter name twice!

So be it! I cannot define two identical parameters in two different parameter sets, but can I define one parameter that is available in both sets?

What if we tried this?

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

This code does not return an error: a good point!

Let's look at the syntax of the function now

```powershell
Get-Command -Name New-MyADUser -Syntax

New-MyADUser [-UserName <string[]>] [-Password <string>] [<CommonParameters>]
New-MyADUser [-FileName <DirectoryInfo>] [-Password <string>] [<CommonParameters>]
```

The `password` parameter is indeed in both parameter sets: VICTORY!

Extrapolating a little, you can imagine a function with several parameter sets. It is clear that putting a parameter into every set this way would become complicated.

So, to simplify, why not put it in none of them!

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

The result is:

```powershell
Get-Command -Name New-MyADUser -Syntax


New-MyADUser [-UserName <string[]>] [-Password <string>] [<CommonParameters>]

New-MyADUser [-FileName <DirectoryInfo>] [-Password <string>] [<CommonParameters>]
```

The `password` parameter is still a member of both parameter sets.

So all you need to do is assign a parameter to **no** parameter set, and it becomes **common to ALL** the parameter sets.

## Conclusion

In this article we have seen:

- What a parameter set is
- What parameter sets are used for
- How to assign a parameter to several parameter sets
- How to assign a parameter to all parameter sets

If you have questions, if I got something wrong, or simply want to chat, feel free to reach out to me on social networks.
