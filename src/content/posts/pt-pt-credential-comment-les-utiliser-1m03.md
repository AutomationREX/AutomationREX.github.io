---
title: "Credential: como os usar?"
description: "As diferentes formas de usar credenciais no PowerShell: Get-Credential, armazenamento com ConvertFrom-SecureString e Export-Clixml."
date: 2019-07-18
lang: "pt-pt"
tags: ["PowerShell", "Credential"]
translationKey: "credential-comment-les-utiliser-1m03"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/credential-comment-les-utiliser-1m03) (em francês).*

_Informação_

Este artigo foi escrito para uma apresentação do [French PowerShell User Group](https://frpsug.com).

Esta apresentação pode ser vista no YouTube, no [canal do FRPSUG](https://www.youtube.com/watch?v=3OR143IPQ4o&t)

# As diferentes formas de usar credenciais…

## Pedido inicial

Desde os meus primeiros passos em PowerShell, coloquei-me muito rapidamente a questão de como gerir as credenciais nos meus scripts.

Desde a necessidade simples, que pode ser tratada de forma básica, até à utilização de credenciais em scripts automáticos, procurei durante muito tempo a melhor forma de o fazer.

## Tratamento do pedido

___1. Get-Credential___

A forma mais simples de usar credenciais é usar o comando básico

```powershell
$cred = Get-Credential -Message "Mensagem apresentada no pop-up" -UserName MonUtilisateur
```

O resultado é o seguinte

```powershell
PS > $cred

UserName                           Password
--------                           --------
MonUtilisateur System.Security.SecureString
```

Esta variável `$cred` pode ser usada, por exemplo, no comando seguinte

```powershell
Enter-PSSession -ComputerName MonComputer -Credential $cred
```

___2. ConvertFrom-SecureString: armazenamento em disco___

Outra solução, um pouco mais avançada, é guardar a palavra-passe num ficheiro no PC.
Naturalmente, este armazenamento deve ser feito de forma segura.
Como antes, começamos por criar o objeto `$Cred`

```powershell
$cred = Get-Credential -Message "Mensagem apresentada no pop-up" -UserName MonUtilisateur
```

Depois, guardamos a palavra-passe de forma encriptada no disco rígido

```powershell
$Cred.Password | ConvertFrom-SecureString | Out-File C:\temp\password.txt
```

No ficheiro c:\temp\password.txt, a palavra-passe tem este aspeto

```xml
01000000d08c9ddf0115d1118c7a00c04fc297eb0100000057670149ac674a41ad9d185a8a82724b0000000002000000000010660000000100002000000093aaaf1ed598a69bbfb4cc77e81dfeb2786f26db6184538833af18054ef1a8a3000000000e800000000200002000000098c97f4f344d0159f337966d55060ad3297cae7515938457a713ddd9eaac5cdf200000003d986891fb27cb3983f798082083ac734d97d6235a186d3cc43db26f63bd44684000000018620d4739c0a26a6261e8c9867e94605cd35c61090c982999d5bb09fb54ec7d9a3499ebeb304c67720edfa37a34fe7fd4bce8fd8468dbee5081f56c81f4ce46
```

Para usar esta palavra-passe guardada de forma segura, é preciso primeiro desencriptá-la.
Para isso, procedemos da seguinte forma

```powershell
$Username = "MonUtilisateur"
$SecurePassword = Get-Content c:\temp\password.txt | ConvertTo-SecureString
$Cred = New-Object System.Management.Automation.PSCredential -ArgumentList $Username,$SecurePassword
```

```powershell
PS > $cred

UserName                           Password
--------                           --------
MonUtilisateur System.Security.SecureString
```

Como no ponto 1, obtemos uma variável `$Cred` utilizável no comando

```powershell
Enter-PSSession -ComputerName MonComputer -Credential $cred
```

___3. Export-Clixml: armazenamento em disco___

A vantagem deste método é que se pode tirar partido da versatilidade do PowerShell para garantir que os dados não são apenas exportados, mas também guardados de forma segura, com cadeias seguras. Note-se que estes ficheiros de credenciais só podem ser abertos pelo mesmo utilizador no mesmo sistema.

Para criar o ficheiro de exportação, procedemos da seguinte forma

```powershell
get-credential -message "palavra-passe do utilizador ?" -UserName MonUtilisateur | Export-Clixml -Path "c:\temp\user.xml"
```

O ficheiro c:\temp\user.xml contém as seguintes informações

```xml
<Objs Version="1.1.0.1" xmlns="http://schemas.microsoft.com/powershell/2004/04">
  <Obj RefId="0">
    <TN RefId="0">
      <T>System.Management.Automation.PSCredential</T>
      <T>System.Object</T>
    </TN>
    <ToString>System.Management.Automation.PSCredential</ToString>
    <Props>
      <S N="UserName">MonUtilisateur</S>
      <SS N="Password">01000000d08c9ddf0115d1118c7a00c04fc297eb0100000057670149ac674a41ad9d185a8a82724b00000000020000000000106600000001000020000000dadd8864c9b930a2eb07a6745ac4fb5711912c318c401f7e35bb91d4d1cc180b000000000e8000000002000020000000b5a862ba266c236357445b773ca38d73ed124cf82d863ac4c11e2b48d57fca4b2000000054180930ba9fd53a6c4bdd9d7f69c044c88072b0d411486bccc1ca3cca417bf440000000d6197eafe8a133235bd1b44e376c3ff02e94da9f39b7d24b9a68ef5dbd629e44180ce15c3e67830d758fa1296f60a98cb2371ef915990c921e728f44c72c4cbd</SS>
    </Props>
  </Obj>
</Objs>
```

Para recuperar as informações, usa-se o comando inverso

```powershell
 $Cred = Import-Clixml -Path "c:\temp\user.xml"
```

Mais uma vez, obtemos a variável `$Cred`

```powershell
PS > $cred

UserName                           Password
--------                           --------
MonUtilisateur System.Security.SecureString
```

Atualmente, a minha preferência é o terceiro método, com ficheiros XML.
