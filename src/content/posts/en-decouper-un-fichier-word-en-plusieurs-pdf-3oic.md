---
title: "Splitting a Word file into several PDFs"
description: "Using PowerShell and Word COM automation to split a large document into one PDF per page, each named after a value found in the page."
date: 2019-07-18
lang: "en"
tags: ["PowerShell", "Regex", "Office"]
translationKey: "decouper-un-fichier-word-en-plusieurs-pdf-3oic"
---

*Originally published on [dev.to](https://dev.to/frpsug/decouper-un-fichier-word-en-plusieurs-pdf-3oic) (in French).*

## Initial request

The initial request came from a colleague.

My colleague receives a large Word document from his ERP, with a different letter for a different recipient on each page.

To import these into the DMS (electronic document management system), he needed to:

* Split the large file into several files (1 page = 1 file)
* Retrieve a value from each document to name the PDF
* Save the new documents as PDF

I did not know much about working with Word from PowerShell (that is an understatement :-) ), so, as usual, I broke the problem down into small steps.

## Processing the request

### Opening and splitting the file

The first step is to open the Word document. To do that, we create a Word object and open the document.

```powershell
$word = New-Object -ComObject word.application
$word.Visible = $True
$doc = $word.Documents.Open($inputFile)
```

I leave "$word.Visible" set to True while debugging, and I will set it to False afterwards so that the processing is completely transparent.

$ImputFile is a variable that contains the path to the Word file to process.

Once the document is open, we get to the heart of the matter: how do you split this X-page document into X one-page documents?

I searched quite a lot online before finding a solution that is perhaps not the most elegant, but which has the merit of working ;-).

The principle is fairly simple: take the document one page at a time, copy/paste it into a new document, and save it.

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

I won't go into detail, but the code is fairly easy to follow. I took this snippet and adapted it to my needs. I admit I don't fully understand everything it does (but it does it :-) ).

We will see the saving part a little further on in the article.

### Retrieving the file name from the Word document

Each new Word document corresponds to a letter for one recipient.
In this case, the unique number I need to find in the Word document is the lease number, which is a sequence of 10 digits always starting with 0.

To find this number I used regular expressions (Regex).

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

I define my pattern: it looks anywhere in the document for the string "de bail" followed by any characters, then a group of 9 digits preceded by a 0.

I apply the pattern and store the result in the variable $regex.

If everything goes well, I get the lease number in the variable $id, which I use to build the document name.

### Saving each document as PDF

```powershell
$path = $outputPath + $id + ".pdf"
$newDoc.saveas([ref] $path, 17)
$newDoc.close([ref]$False)
```

$OutputPath is a variable that contains the path to the destination folder for my PDF files.

Here is the complete function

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
