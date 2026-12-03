---
title: "Dividir um ficheiro Word em vários PDF"
description: "Usar PowerShell e a automação COM do Word para dividir um documento grande em um PDF por página, cada um com o nome de um valor encontrado na página."
date: 2019-07-18
lang: "pt-pt"
tags: ["PowerShell", "Regex", "Office"]
translationKey: "decouper-un-fichier-word-en-plusieurs-pdf-3oic"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/decouper-un-fichier-word-en-plusieurs-pdf-3oic) (em francês).*

## Pedido inicial

O pedido inicial veio de um colega.

O meu colega recebe do seu ERP um documento Word grande, com uma carta diferente para cada destinatário, uma por página.

Para o integrar no GED (gestão eletrónica de documentos), precisava de:

* Dividir o ficheiro grande em vários ficheiros (1 página = 1 ficheiro)
* Obter um valor em cada documento para nomear o PDF
* Guardar os novos documentos em PDF

Como não conhecia muito bem (é um eufemismo :-) ) a manipulação do Word através do PowerShell, dividi, como de costume, o raciocínio em pequenas etapas.

## Tratamento do pedido

### Abrir e dividir o ficheiro

A primeira etapa é abrir o documento Word. Para isso, é preciso instanciar um objeto Word e abrir o documento.

```powershell
$word = New-Object -ComObject word.application
$word.Visible = $True
$doc = $word.Documents.Open($inputFile)
```

Deixo "$word.Visible" a True enquanto estou em depuração, e depois passo-o a False para que o tratamento seja totalmente transparente.

$ImputFile é uma variável que contém o caminho para o meu ficheiro Word a tratar.

Uma vez aberto o documento, entramos no cerne da questão: como dividir este documento de X páginas em X documentos de uma página?

Pesquisei bastante na internet antes de encontrar uma solução que, talvez não seja a mais elegante, mas que tem o mérito de funcionar ;-).

O princípio é bastante simples: pegamos numa página de cada vez no documento e fazemos copiar/colar para um novo documento que guardamos.

```powershell
$pages = $doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticPages)
$rngPage = $doc.Range()

for ($i = 1; $i -le $pages; $i += $pageLength)
{

    [Void]$word.Selection.GoTo([Microsoft.Office.Interop.Word.WdGoToItem]::wdGoToPage,

        [Microsoft.Office.Interop.Word.WdGoToDirection]::wdGoToAbsolute,

        $i #Starting Page

    )

    $rngPage.Start = $word.Selection.Start


    [Void]$word.Selection.GoTo([Microsoft.Office.Interop.Word.WdGoToItem]::wdGoToPage,

        [Microsoft.Office.Interop.Word.WdGoToDirection]::wdGoToAbsolute,

        $i + $pageLength #Next page Number

    )

    $rngPage.End = $word.Selection.Start

    $marginTop = $word.Selection.PageSetup.TopMargin
    $marginBottom = $word.Selection.PageSetup.BottomMargin
    $marginLeft = $word.Selection.PageSetup.LeftMargin
    $marginRight = $word.Selection.PageSetup.RightMargin

    $rngPage.Copy()
    $newDoc = $word.Documents.Add()

    $word.Selection.PageSetup.TopMargin = $marginTop
    $word.Selection.PageSetup.BottomMargin = $marginBottom
    $word.Selection.PageSetup.LeftMargin = $marginLeft
    $word.Selection.PageSetup.RightMargin = $marginRight

    $word.Selection.Paste() # Now we have our new page on a new doc
    $word.Selection.EndKey(6, 0) #Move to the end of the file
    $word.Selection.TypeBackspace() #Seems to grab an extra section/page break
    $word.Selection.Delete() #Now we have our doc down to size
}
```

Não vou entrar em detalhe, mas o código é bastante compreensível. Peguei neste excerto e adaptei-o às minhas necessidades. Confesso que não percebo totalmente tudo o que ele faz (mas faz :-) ).

Veremos a parte de gravação um pouco mais à frente no artigo.

### Obter o nome do ficheiro a partir do documento Word

Cada novo documento Word criado corresponde a uma carta para um destinatário.
Neste caso, o número único que tenho de encontrar no documento Word é o número do contrato de arrendamento, uma sequência de 10 algarismos que começa sempre por 0.

Para encontrar este número, usei expressões regulares (Regex).

```powershell
$FileNamePattern = ".*de bail.*(0\d{9})"
$regex = [Regex]::Match($rngPage.Text, $fileNamePattern)

if ($regex.Success) {
    $id = $regex.Groups[1].Value
}
else {
    $id = "patternNotFound" + $i
}
```

Defino o meu padrão: procura, em qualquer parte do documento, a string "de bail" seguida de qualquer carácter, e depois um grupo de 9 algarismos precedido por um 0.

Aplico o padrão e guardo o resultado na variável $regex.

Se tudo correr bem, obtenho o número do contrato na variável $id, com o qual formo o nome do documento.

### Guardar cada documento em PDF

```powershell
$path = $outputPath + $id + ".pdf"
$newDoc.saveas([ref] $path, 17)
$newDoc.close([ref]$False)
```

$OutputPath é uma variável que contém o caminho para a pasta de destino dos meus ficheiros PDF.

Eis a função completa

```powershell
function Convert-Docx2Pdf {

[CmdletBinding()]
param (
    [Parameter(Mandatory = $False)][string]$FileNamePattern = ".*de bail.*(0\d{9})",
    [Parameter(Mandatory = $False)][string]$pageLength = 1,
    [Parameter(Mandatory = $true)][string]$InputFile ,
    [Parameter(Mandatory = $False)][string]$outputPath = $env:temp + "\Outputdir\"
)

BEGIN {
if (Test-Path $outputPath) {
    Remove-Item -Path $outputPath -Recurse -Force -Confirm:$false
}
New-Item -Path $outputPath -ItemType Directory -Force -Confirm:$false
}

PROCESS {
$word = New-Object -ComObject word.application

$word.Visible = $False



$doc = $word.Documents.Open($inputFile)

$pages = $doc.ComputeStatistics([Microsoft.Office.Interop.Word.WdStatistic]::wdStatisticPages)



$rngPage = $doc.Range()



for ($i = 1; $i -le $pages; $i += $pageLength)
{

    [Void]$word.Selection.GoTo([Microsoft.Office.Interop.Word.WdGoToItem]::wdGoToPage,

        [Microsoft.Office.Interop.Word.WdGoToDirection]::wdGoToAbsolute,

        $i #Starting Page

    )

    $rngPage.Start = $word.Selection.Start



    [Void]$word.Selection.GoTo([Microsoft.Office.Interop.Word.WdGoToItem]::wdGoToPage,

        [Microsoft.Office.Interop.Word.WdGoToDirection]::wdGoToAbsolute,

        $i + $pageLength #Next page Number

    )

    $rngPage.End = $word.Selection.Start



    $marginTop = $word.Selection.PageSetup.TopMargin

    $marginBottom = $word.Selection.PageSetup.BottomMargin

    $marginLeft = $word.Selection.PageSetup.LeftMargin

    $marginRight = $word.Selection.PageSetup.RightMargin


    $rngPage.Copy()

    $newDoc = $word.Documents.Add()


    $word.Selection.PageSetup.TopMargin = $marginTop

    $word.Selection.PageSetup.BottomMargin = $marginBottom

    $word.Selection.PageSetup.LeftMargin = $marginLeft

    $word.Selection.PageSetup.RightMargin = $marginRight



    $word.Selection.Paste() # Now we have our new page on a new doc

    $word.Selection.EndKey(6, 0) #Move to the end of the file

    $word.Selection.TypeBackspace() #Seems to grab an extra section/page break

    $word.Selection.Delete() #Now we have our doc down to size



    #Get Name

    $regex = [Regex]::Match($rngPage.Text, $fileNamePattern)

    if ($regex.Success) {
        $id = $regex.Groups[1].Value
    }
    else {
        $id = "patternNotFound" + $i
    }


    $path = $outputPath + $id + ".pdf"

    $newDoc.saveas([ref] $path, 17)

    $newDoc.close([ref]$False)
}
}

END {
[gc]::collect()
[gc]::WaitForPendingFinalizers()
}
}
```
