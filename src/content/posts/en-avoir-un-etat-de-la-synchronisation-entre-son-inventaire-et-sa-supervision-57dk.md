---
title: "Checking synchronisation between inventory and monitoring"
description: "A PowerShell script that compares the servers listed in GLPI with the hosts monitored in Centreon, and tells you what is missing on each side."
date: 2019-07-18
lang: "en"
tags: ["PowerShell", "Centreon", "GLPI"]
translationKey: "avoir-un-etat-de-la-synchronisation-entre-son-inventaire-et-sa-supervision-57dk"
---

*Originally published on [dev.to](https://dev.to/frpsug/avoir-un-etat-de-la-synchronisation-entre-son-inventaire-et-sa-supervision-57dk) (in French).*

## Initial need

I use the following tools every day:

* Centreon for monitoring
* GLPI for my inventory

Unfortunately I am not the only one who creates and manages servers, but I am the only one who manages monitoring.
As always in this kind of situation, servers are often created without my knowledge, and the inventory and the monitoring drift apart.

The FusionInventory agent is deployed by GPO on every server joined to the domain, so in theory my inventory should be more or less up to date.

The goal was therefore to build a tool that retrieves the server information stored in my GLPI and compares it with the objects present in the monitoring.

The steps are:

* Connect to the MySQL databases
* Export the information from both databases
* Compare the information with a result that is readable for the user

## Step 1: Connecting to a MySQL database

To connect to a MySQL database, you first need to install the following .NET connector: [Connector/NET](https://dev.mysql.com/downloads/connector/net/5.2.html "Link to Connector .Net")

Then, first, load this connector so that it can be used by adding the following command at the start of our script.

```powershell
[void] [system.reflection.Assembly]::LoadWithPartialName("MySql.Data")
```

As usual, we set a few variables to make the script easier to use

```powershell
$ServGLPI = "srv-glpi01" #GLPI server address
$UserGlpi = "root"  #User name used to connect
$PasswordGlpi = "sdfghjkl" #User password
$DbGlpi = "glpidb" #MySQL database name

$ServCentreon = "srv-centreon01" #Centreon server address
$UserCentreon = "root"  #User name used to connect
$PasswordCentreon = "sdfghjkl" #User password
$DbCentreon = "centreondb" #MySQL database name

$port = "3306"  #MySQL server listening port
```

Next we create a connection string to our MySQL servers

```powershell
$ConnInventaire = “server=$ServGlpi;uid=$UserGlpi;password=$PasswordGlpi;database=$DbGlpi;Port=$Port"
$ObjMysqlInventaire = New-Object MySql.Data.MySqlClient.MySqlConnection($ConnInventaire)
$ObjMysqlInventaire.Open()

$ConnSuperviser = “server=$ServerCentreon;uid=$UserCentreon;password=$PasswordCentreon;database=$DbCentreon;Port=$Port"
$ObjMysqlSuperviser = New-Object MySql.Data.MySqlClient.MySqlConnection($ConnSuperviser)
$ObjMysqlSuperviser.Open()
```

At this point we have 2 open connections *$ConnInventaire and $ConnSuperviser* to the databases on the servers SRV-GLPI01 and SRV-CENTREON01.

We can now use these connections for the second step.

## Step 2: Querying the databases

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

First I create a variable *$ReqInventaire* that holds my query. In this case I retrieve all machines of type server.

> Small tip: to find this query, I put GLPI in debug mode ;-)

```powershell
$SQLCommand = New-Object MySql.Data.MySqlClient.MySqlCommand($ReqInventaire,$ObjMysqlInventaire)
$MySQLDataAdaptater = New-Object MySql.Data.MySqlClient.MySqlDataAdapter($SQLCommand)
$MySQLDataSet = New-Object System.Data.DataSet
$RecordCount = $MySQLDataAdaptater.Fill($MySQLDataSet)
$ServersInventorier = $MySQLDataSet.Tables
$ObjMysqlInventaire.close()
```

Next, I run this query on my $ObjMysqlInventaire connection, fetch the data into a DataSet, and finally export the information I need from that DataSet into the variable $ServersInventorier.

> For more information on this part, have a look at [Google](http:///www.google.Fr)

I do the same for the query on Centreon

```powershell
$ReqSuperviser = "SELECT nagios_hosts.display_name AS Name FROM nagios_hosts ORDER BY Name ASC "
$SQLCommand = New-Object MySql.Data.MySqlClient.MySqlCommand($ReqSuperviser,$ObjMysqlSuperviser)
$MySQLDataAdaptater = New-Object MySql.Data.MySqlClient.MySqlDataAdapter($SQLCommand)
$MySQLDataSet = New-Object System.Data.DataSet
$RecordCount = $MySQLDataAdaptater.Fill($MySQLDataSet)
$ServersSupeviser = $MySQLDataSet.Tables
$ObjMysqlSuperviser.close()
```

At this point we have 2 variables, $ServersInventorier and $ServersSupeviser, containing respectively the list of servers inventoried in GLPI and the list of servers monitored in Centreon.

## Step 3: Comparing the 2 lists

To compare these 2 lists I used the Compare-Object cmdlet (quite simply ;-) )

> The Compare-Object cmdlet compares two sets of objects. One set of objects is the "reference set," and the other set is the "difference set."
The result of the comparison indicates whether a property value appeared only in the object from the reference set (indicated by the <= symbol), only in the object from the difference set (indicated by the => symbol) or, if the IncludeEqual parameter is specified, in both objects (indicated by the == symbol). [excerpt from the online documentation](https://docs.microsoft.com/fr-fr/powershell/module/microsoft.powershell.utility/compare-object?view=powershell-6)

So, as the excerpt above explains, we need:

* reference set = $ServersInventorier
* difference set = $ServersSupeviser
* IncludeEqual: because I still want to know whether my machine is both inventoried and monitored

```powershell
$Servers = Compare-Object -ReferenceObject $ServersInventorier.name -DifferenceObject $ServersSupeviser.name -IncludeEqual
ForEach ($server in $Servers)
{
    Switch ($server.SideIndicator)
    {
        "==" {Write-Host $server.SideIndicator $server.InputObject "is inventoried and monitored" }
        "<=" {Write-Host $server.SideIndicator $server.InputObject "is inventoried but NOT monitored"}
        "=>" {Write-Host $server.SideIndicator $server.InputObject "is monitored but NOT inventoried"}
    }
}
```

To do this, I store the result of the compare-object command in a variable $Servers.
Then I loop over this variable to display a clear sentence depending on each case.

The output of this loop looks like this

```powershell
== Server01 is inventoried and monitored
=> Server10 is monitored but NOT inventoried
<= Server20 is inventoried but NOT monitored
```

With that, all I have left to do is update my inventory and my monitoring as needed.
