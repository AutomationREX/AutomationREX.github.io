---
title: "Verificar a sincronização entre o inventário e a supervisão"
description: "Um script PowerShell que compara os servidores registados no GLPI com os hosts supervisionados no Centreon, e indica o que falta em cada lado."
date: 2019-07-18
lang: "pt-pt"
tags: ["PowerShell", "Centreon", "GLPI"]
translationKey: "avoir-un-etat-de-la-synchronisation-entre-son-inventaire-et-sa-supervision-57dk"
---

*Artigo publicado originalmente no [dev.to](https://dev.to/frpsug/avoir-un-etat-de-la-synchronisation-entre-son-inventaire-et-sa-supervision-57dk) (em francês).*

## Necessidade inicial

Uso todos os dias as seguintes ferramentas:

* Centreon para a supervisão
* GLPI para o inventário

Infelizmente não sou o único a gerir e criar servidores, mas sou o único a gerir a supervisão.
Como é habitual neste tipo de situação, há servidores criados sem que eu seja informado, e acaba por surgir uma dessincronização entre a supervisão e o inventário.

O agente de inventário FusionInventory é enviado por GPO para todos os servidores integrados no domínio, por isso, em princípio, o inventário deve estar mais ou menos atualizado.

O objetivo era, portanto, criar uma ferramenta que recolha as informações dos servidores presentes no meu GLPI e as compare com os objetos existentes na supervisão.

As etapas são as seguintes:

* Ligar às bases de dados MySQL
* Exportar as informações das duas bases
* Comparar as informações com um resultado legível para o utilizador

## Etapa 1: ligação a uma base de dados MySQL

Para ligar a uma base de dados MySQL, é necessário instalar previamente o conector .NET seguinte: [Connector/NET](https://dev.mysql.com/downloads/connector/net/5.2.html "Link to Connector .Net")

Depois, primeiro é preciso carregar este conector para o poder usar, acrescentando o comando seguinte no início do script.

```powershell
[void] [system.reflection.Assembly]::LoadWithPartialName("MySql.Data")
```

Como de costume, definimos algumas variáveis para simplificar a utilização do script

```powershell
$ServGLPI = "srv-glpi01" #Endereço do servidor GLPI
$UserGlpi = "root"  #Nome do utilizador usado para ligar
$PasswordGlpi = "sdfghjkl" #Palavra-passe do utilizador
$DbGlpi = "glpidb" #Nome da base de dados MySQL

$ServCentreon = "srv-centreon01" #Endereço do servidor Centreon
$UserCentreon = "root"  #Nome do utilizador usado para ligar
$PasswordCentreon = "sdfghjkl" #Palavra-passe do utilizador
$DbCentreon = "centreondb" #Nome da base de dados MySQL

$port = "3306"  #Porta de escuta do servidor MySQL
```

Em seguida, criamos uma string de ligação para os nossos servidores MySQL

```powershell
$ConnInventaire = “server=$ServGlpi;uid=$UserGlpi;password=$PasswordGlpi;database=$DbGlpi;Port=$Port"
$ObjMysqlInventaire = New-Object MySql.Data.MySqlClient.MySqlConnection($ConnInventaire)
$ObjMysqlInventaire.Open()

$ConnSuperviser = “server=$ServerCentreon;uid=$UserCentreon;password=$PasswordCentreon;database=$DbCentreon;Port=$Port"
$ObjMysqlSuperviser = New-Object MySql.Data.MySqlClient.MySqlConnection($ConnSuperviser)
$ObjMysqlSuperviser.Open()
```

A partir deste momento temos 2 ligações abertas, *$ConnInventaire e $ConnSuperviser*, respetivamente para as bases de dados nos servidores SRV-GLPI01 e SRV-CENTREON01.

Podemos agora usar estas ligações para passar à segunda etapa.

## Etapa 2: consultar as bases de dados

```powershell
$ReqInventaire = "SELECT `glpi_computers`.name AS `Name`, `glpi_states`.`completename` AS `State`, `glpi_computertypes`.name AS `Type`, `glpi_computermodels`.name AS `Modele`, `glpi_locations`.`completename` AS `Localisation`
FROM `glpi_computers`
LEFT JOIN `glpi_entities` ON (`glpi_computers`.`entities_id` = `glpi_entities`.`id` )
LEFT JOIN `glpi_states` ON (`glpi_computers`.`states_id` = `glpi_states`.`id` )
LEFT JOIN `glpi_manufacturers` ON (`glpi_computers`.`manufacturers_id` = `glpi_manufacturers`.`id` )
LEFT JOIN `glpi_computertypes` ON (`glpi_computers`.`computertypes_id` = `glpi_computertypes`.`id` )
LEFT JOIN `glpi_computermodels` ON (`glpi_computers`.`computermodels_id` = `glpi_computermodels`.`id` )
LEFT JOIN `glpi_operatingsystems` ON (`glpi_computers`.`operatingsystems_id` = `glpi_operatingsystems`.`id` )
LEFT JOIN `glpi_locations` ON (`glpi_computers`.`locations_id` = `glpi_locations`.`id` )
LEFT JOIN `glpi_items_deviceprocessors` ON (`glpi_computers`.`id` = `glpi_items_deviceprocessors`.`items_id` AND `glpi_items_deviceprocessors`.`itemtype` = 'Computer' )
LEFT JOIN `glpi_deviceprocessors` AS `glpi_deviceprocessors_7083fb7d2b7a8b8abd619678acc5b604` ON (`glpi_items_deviceprocessors`.`deviceprocessors_id` = `glpi_deviceprocessors_7083fb7d2b7a8b8abd619678acc5b604`.`id` )
LEFT JOIN `glpi_ipaddresses` AS `glpi_ipaddresses_0cc35feab42e5909929ff742b4834540` ON (`glpi_computers`.`id` = `glpi_ipaddresses_0cc35feab42e5909929ff742b4834540`.`mainitems_id` AND `glpi_ipaddresses_0cc35feab42e5909929ff742b4834540`.`mainitemtype` = 'Computer' AND `glpi_ipaddresses_0cc35feab42e5909929ff742b4834540`.`is_deleted` = 0 )
WHERE `glpi_computers`.`is_deleted` = '0' AND `glpi_computers`.`is_template` = '0' AND ( (`glpi_computertypes`.`id` = '22') AND (`glpi_states`.`id` = '1') ) GROUP BY `glpi_computers`.`id`
ORDER BY `Name` ASC "
```

Primeiro, crio uma variável *$ReqInventaire* que contém a minha consulta. Neste caso, obtenho todas as máquinas do tipo servidor.

> Pequena dica: para encontrar esta consulta, pus o GLPI em modo debug ;-)

```powershell
$SQLCommand = New-Object MySql.Data.MySqlClient.MySqlCommand($ReqInventaire,$ObjMysqlInventaire)
$MySQLDataAdaptater = New-Object MySql.Data.MySqlClient.MySqlDataAdapter($SQLCommand)
$MySQLDataSet = New-Object System.Data.DataSet
$RecordCount = $MySQLDataAdaptater.Fill($MySQLDataSet)
$ServersInventorier = $MySQLDataSet.Tables
$ObjMysqlInventaire.close()
```

Depois, executo esta consulta na minha ligação $ObjMysqlInventaire, recolho os dados num DataSet e, por fim, exporto para a variável $ServersInventorier as informações de que preciso.

> Para mais informações sobre esta parte, pode pesquisar no [Google](http:///www.google.Fr)

Faço o mesmo para a consulta ao Centreon

```powershell
$ReqSuperviser = "SELECT nagios_hosts.display_name AS Name FROM nagios_hosts ORDER BY Name ASC "
$SQLCommand = New-Object MySql.Data.MySqlClient.MySqlCommand($ReqSuperviser,$ObjMysqlSuperviser)
$MySQLDataAdaptater = New-Object MySql.Data.MySqlClient.MySqlDataAdapter($SQLCommand)
$MySQLDataSet = New-Object System.Data.DataSet
$RecordCount = $MySQLDataAdaptater.Fill($MySQLDataSet)
$ServersSupeviser = $MySQLDataSet.Tables
$ObjMysqlSuperviser.close()
```

Neste ponto, temos duas variáveis, $ServersInventorier e $ServersSupeviser, que contêm respetivamente a lista de servidores inventariados no GLPI e a lista de servidores supervisionados no Centreon.

## Etapa 3: comparar as duas listas

Para comparar estas duas listas, usei o cmdlet Compare-Object (simplesmente ;-) )

> O cmdlet Compare-Object compara dois conjuntos de objetos. Um conjunto é o "conjunto de referência" e o outro é o "conjunto de diferença".
O resultado da comparação indica se um valor de propriedade aparece apenas no objeto do conjunto de referência (indicado pelo símbolo <=), apenas no objeto do conjunto de diferença (indicado pelo símbolo =>) ou, se o parâmetro IncludeEqual for especificado, em ambos os objetos (indicado pelo símbolo ==). [extrato da documentação online](https://docs.microsoft.com/fr-fr/powershell/module/microsoft.powershell.utility/compare-object?view=powershell-6)

Assim, como explica o extrato acima, precisamos de:

* conjunto de referência = $ServersInventorier
* conjunto de diferença = $ServersSupeviser
* IncludeEqual: porque quero saber se a minha máquina está inventariada e supervisionada

```powershell
$Servers = Compare-Object -ReferenceObject $ServersInventorier.name -DifferenceObject $ServersSupeviser.name -IncludeEqual
ForEach ($server in $Servers)
{
    Switch ($server.SideIndicator)
    {
        "==" {Write-Host $server.SideIndicator $server.InputObject "está inventariado e supervisionado" }
        "<=" {Write-Host $server.SideIndicator $server.InputObject "está inventariado mas NÃO supervisionado"}
        "=>" {Write-Host $server.SideIndicator $server.InputObject "está supervisionado mas NÃO inventariado"}
    }
}
```

Para isso, guardo o resultado do comando compare-object numa variável $Servers.
Depois percorro esta variável para apresentar uma frase clara conforme cada caso.

O resultado deste ciclo tem este aspeto

```powershell
== Servidor01 está inventariado e supervisionado
=> Servidor10 está supervisionado mas NÃO inventariado
<= Servidor20 está inventariado mas NÃO supervisionado
```

Com isto, só me resta atualizar o meu inventário e a minha supervisão conforme o caso.
