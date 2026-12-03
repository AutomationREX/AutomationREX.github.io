---
title: "Show me your profile!"
description: "What a PowerShell profile is, the four profile locations and how to build one, with a practical example."
date: 2022-04-21
lang: "en"
tags: ["PowerShell"]
translationKey: "montre-moi-ton-profile--1enh"
---

*Originally published on [dev.to](https://dev.to/frpsug/montre-moi-ton-profile--1enh) (in French).*

_Information_

This article was written for a [French PowerShell User Group](https://frpsug.com) presentation.

This presentation can be watched on YouTube on the [FRPSUG channel](https://youtu.be/kRwxrg7c94o)

## What is a profile?

Obviously that is the first question you might ask ;-)

A PowerShell profile is simply a script:

* with a special name
* located in a special folder
* that runs when PowerShell starts

Profiles are used to customise your environment:

* adding aliases
* adding functions
* connecting drives
* ...

## The different types of profile

In the previous point I mentioned several profiles. There is indeed a profile for each host:

* Windows PowerShell
* PowerShell (core)

but there is also a profile that applies to all hosts.

As with host profiles, there is one profile for all users of a machine, or one for the current user.

So in summary, a profile applies:

* to the host currently in use (CurrentHost) or to all hosts (AllHosts)
* to the currently logged-in user (CurrentUser) or to all users (AllUsers)

The possible combinations are therefore:

```
* AllUsers, AllHosts
* AllUsers, CurrentHost
* CurrentUser, AllHosts
* CurrentUser, CurrentHost
```

The order above is not a coincidence: it is the order in which profiles are loaded when a console starts.

To address these different profiles, we use the $PROFILE variable as follows:

```
* AllUsers, AllHosts       => $PROFILE.AllUsersAllHosts
* AllUsers, CurrentHost    => $PROFILE.AllUsersCurrentHost
* CurrentUser, AllHosts    => $PROFILE.CurrentUserAllHosts
* CurrentUser, CurrentHost => $PROFILE.CurrentUserCurrentHost
```

By default, when we talk about the $PROFILE variable, we mean $PROFILE.CurrentUserCurrentHost

Each combination is stored in a specific folder (for Windows PowerShell and PowerShell Core):

```
* $PROFILE.AllUsersAllHosts       => $PSHOME\Profile.ps1
* $PROFILE.AllUsersCurrentHost    => $PSHOME\Microsoft.PowerShell_profile.ps1
* $PROFILE.CurrentUserAllHosts    => $Home\[My]Documents\PowerShell\Profile.ps1
* $PROFILE.CurrentUserCurrentHost => $Home\[My]Documents\PowerShell\Microsoft.PowerShell_profile.ps1

```
> $PSHOME refers to the PowerShell installation folder: C:\Windows\System32\WindowsPowerShell\v1.0
for Windows PowerShell, C:\Program Files\PowerShell\7-preview for PowerShell Core.

For other environments (ISE, VSCode) the paths are the same, but the file names may differ.

## How to create a profile

The first step is to check whether a profile file already exists

```
Test-Path -Path $PROFILE
False
```

If the result is `False`, simply create the file

```
New-Item -ItemType File -path $PROFILE -force
```

Then edit it with any text editor (Notepad, Notepad++, VSCode)

```
notepad $PROFILE
```

## So what do you put in a profile?

As we have seen, a PowerShell profile is a script like any other. So we can put in it anything that can go in a "normal" script.

For example, in the profile `$PROFILE.AllUsersAllHosts` on my machine I have this function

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
    $ElevationMode = 'Privileged'
    $host.UI.RawUI.BackGroundColor = 'DarkRed'
    Clear-Host
}
else
{
    $ElevationMode = 'Not privileged'
    #$host.UI.RawUI.BackGroundColor = 'DarkMagenta'
    Clear-Host
}

$CurrentUser =
[System.Security.Principal.WindowsIdentity]::GetCurrent()

Write-Host '+---------------------------------------------------+'
Write-Host ("+- Hello {0} " -f ($CurrentUser.Name).split('\')[1])
Write-Host '+---------------------------------------------------+'
#endregion <Admin or Not>
```

This function displays, in the window title, whether the console was launched as administrator

![Image description](https://dev-to-uploads.s3.amazonaws.com/uploads/articles/sdxtkjqcfsseg4sd2l7d.png)

or as a normal user

![Image description](https://dev-to-uploads.s3.amazonaws.com/uploads/articles/hw8pypm3b8sddnbqz87f.png)

I also have a module installation function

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

These are modules I use to build my projects when I code.

For more profile examples, a quick search online will help.
