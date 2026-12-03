---
title: "Parameter validation in a PowerShell function"
description: "Use PowerShell's parameter validation attributes to check a function's inputs, instead of writing manual tests."
date: 2022-04-21
lang: "en"
tags: ["PowerShell", "Scripting", "Best practices"]
translationKey: "validation-powershell"
---

*Originally published on [dev.to](https://dev.to/frpsug/la-validation-des-parametres-dans-une-fonction-powershell-gf3) (in French).*

In this article we will look at a PowerShell feature: parameter validation.

Its purpose, as its name suggests, is to check that the value passed to a function parameter is the one we expect.

Throughout this article we will use the following script as our running example.

```powershell
function Do-SomeThing {
    [CmdletBinding()]
    param (
        [String[]]$ComputerName,
        [Int]$Age
    )

    begin {
        # ComputerName must not be null or empty
        if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
            throw "The value of ComputerName cannot be empty or null"
        }
        # Check that the computer name does not exceed 13 characters
        If ($ComputerName.Length -gt 13) {
            Throw "The computer name must not exceed 13 characters"
        }

        # The age of the computer must be between 5 and 10 years
        if (!(($Age -gt 5) -and ($Age -lt 10))) {
            throw "The age must be between 5 and 10 years"
        }

    }

    process {
    }

    end {
    }
}

```

## [ValidateNotNullOrEmpty()] and [ValidateNotNull()]

`ValidateNotNull`: only checks whether the value passed to the parameter is null. It will still accept an empty string.

`ValidateNotNullOrEmpty`: also checks for null, and for empty strings or empty collections.

In our example we can replace the following test

```powershell
if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
    throw "The value of ComputerName cannot be empty or null"
}
```

by simply changing the declaration of our variable `$ComputerName`

```powershell
Param (
    [ValidateNotNullOrEmpty()]
    [String[]]$ComputerName
)
```

## [ValidateLength()]

This validation sets a minimum and a maximum length for a parameter.

In our example we want the `ComputerName` parameter to be at least 1 character and at most 13 characters long.

So we can replace the test

```powershell
    If ($ComputerName.Length -gt 13) {
        Throw "The computer name must not exceed 13 characters"
    }
```

with the following parameter declaration

```powershell
Param (
    [ValidateLength(1,13)]
    [String[]]$ComputerName
)
```

But wait! We had already changed this parameter declaration to add `[ValidateNotNullOrEmpty()]`?

Indeed, parameter validations can be combined.
In our case we declare the parameter like this:

```powershell
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [String[]]$ComputerName
    )
```

`ComputerName` must be neither null nor empty, and must be between 1 and 13 characters long.

## [ValidateRange()]

This is the equivalent of [ValidateLength()] for numbers.
Like [ValidateLength()], it sets a minimum and a maximum value that a parameter can take.

In our example the age of the computer must be between 5 and 10 years.
We had the following test:

```powershell
    if (!(($Age -gt 5) -and ($Age -lt 10))) {
        throw "The age must be between 5 and 10 years"
    }
```

We can therefore replace this test with:

```powershell
param (
    [ValidateRange(5,10)]
    [int]$Age
    )
```

## [ValidateCount()]

Like ValidateRange(), it sets the minimum and maximum number of items that a collection passed as a parameter can contain.

```powershell
    param (
        [ValidateNotNullOrEmpty()]
        [ValidateLength(1,13)]
        [ValidateCount(1,3)]
        [String[]]$ComputerName
    )
```

In our example the `ComputerName` parameter must be neither null nor empty, must be between 1 and 13 characters long, and we can pass only 1 to 3 objects in the collection.

## [ValidateSet()]

This validation provides a list of accepted values for the parameter.

It can be made case-sensitive by setting `ignorecase` to `$False` at the end of the declaration.

The following validation test

```powershell
        # Make sure the value is one of the expected ones
        if("SIEGE","AGENCE","STOCK" -notcontains $Site) {
            throw "The site must be SIEGE, AGENCE or STOCK"
        }
```

can be replaced by the following declaration of the `Site` variable

```powershell
    param (
        [ValidateSet("SIEGE","AGENCE","STOCK",ignorecase=$true)]
        [String]$Site
    )
```

In our example, the parameter can only take one of the 3 defined values.

We also made the check case-insensitive, so SIEGE, Siege and sieGE are all accepted.

## [ValidatePattern()]

This validation uses a regular expression (REGEX) to test the value of a parameter.

In our script we had the following test:

```powershell
        # Check that the ComputerName follows the company naming convention
        if ($ComputerName -notmatch "^SRV-\D{6}\d{3}$") {
            Throw "The ComputerName must be in the form SRV-LETTERS(6)DIGITS(3)"
        }
```

We want to make sure that the `ComputerName` parameter is always a string starting with SRV-, followed by 6 letters and 3 digits.

We can replace this test with the validation:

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

This validation runs a script to check the value of the parameter.

Our test that checks that a path exists and is a folder

```powershell
        # Check that the path passed as a parameter exists and is a folder
        IF (!(Test-Path $Path -PathType 'Container'))
        {
            Throw "$($Path) is not a valid folder"
        }
```

can be replaced by the following validation

```powershell
    param (
        [ValidateScript(
            {IF (!(Test-Path -Path $_)) {
                Throw "$($Path) is not a valid folder"
            } else {
                $true
            }
            }
        )]
        [String]$Path
    )
```

As you can imagine, the script can be much more complicated than a simple test like this one.

## Conclusion

To conclude, we can simply compare our two versions of the script.

The original script

```powershell
function Do-SomeThing {
    [CmdletBinding()]
    param (
        [String[]]$ComputerName,
        [Int]$Age
    )

    begin {
        # ComputerName must not be null or empty
        if (($null -eq $ComputerName) -or ($ComputerName -eq "")) {
            throw "The value of ComputerName cannot be empty or null"
        }
        # Check that the computer name does not exceed 13 characters
        If ($ComputerName.Length -gt 13) {
            Throw "The computer name must not exceed 13 characters"
        }

        # The age of the computer must be between 5 and 10 years
        if (!(($Age -gt 5) -and ($Age -lt 10))) {
            throw "The age must be between 5 and 10 years"
        }

    }

    process {
    }

    end {
    }
}
```

The final script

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
            Throw "$($Path) is not a valid folder"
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

We can clearly see that we have reduced the amount of code needed to validate the parameters, which makes the script easier to understand.
