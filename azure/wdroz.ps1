# Wdrożenie na Azure: rejestr obrazów, baza PostgreSQL i strona w Container Apps.
# Wymaga: Azure CLI (az login) i Docker Desktop. Uruchom w folderze projektu: powershell -ExecutionPolicy Bypass -File azure\wdroz.ps1
# Ponowne uruchomienie buduje nowy obraz i aktualizuje stronę.
param(
  [Parameter(Mandatory)] [string] $Nazwa,      # małe litery i cyfry, unikalne w całym Azure, np. mojekreatorcv7
  [Parameter(Mandatory)] [string] $Region,     # region dozwolony dla Twojego konta, np. polandcentral
  [Parameter(Mandatory)] [string] $Administrator, [Parameter(Mandatory)] [string] $AdresAdministratora, [Parameter(Mandatory)] [string] $EmailAdministratora,
  [Parameter(Mandatory)] [string] $NadawcaMaili # np. DoNotReply@xxxx.azurecomm.net
)
$ErrorActionPreference = 'Stop'
function Az { $wynik = & az.cmd @args --only-show-errors; if ($LASTEXITCODE -ne 0) { throw "Polecenie az nie powiodło się: $($args[0..2] -join ' ')" }; $wynik }
function Tajne($opis) { $s = Read-Host $opis -AsSecureString; [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
if ($Nazwa -cnotmatch '^[a-z][a-z0-9]{4,20}$') { throw 'Nazwa: 5-21 znaków, małe litery i cyfry, na początku litera.' }

$grupa = "$Nazwa-grupa"; $wersja = Get-Date -Format 'yyyyMMddHHmm'; $obraz = "$Nazwa.azurecr.io/kreator-cv:$wersja"
foreach ($p in 'Microsoft.App', 'Microsoft.ContainerRegistry', 'Microsoft.DBforPostgreSQL', 'Microsoft.OperationalInsights') { Az provider register --namespace $p --wait | Out-Null }
Az group create --name $grupa --location $Region | Out-Null

Write-Host '1/4 Rejestr i obraz (pierwsze wysłanie to około 2,7 GB)'
Az acr create --resource-group $grupa --name $Nazwa --location $Region --sku Standard --admin-enabled true | Out-Null
docker build --platform linux/amd64 -t $obraz .; if ($LASTEXITCODE -ne 0) { throw 'Budowanie obrazu nie powiodło się.' }
Az acr login --name $Nazwa | Out-Null
docker push $obraz; if ($LASTEXITCODE -ne 0) { throw 'Wysłanie obrazu nie powiodło się.' }

$strony = @(Az containerapp list --resource-group $grupa --query '[].name' --output tsv)
if ($strony -contains $Nazwa) {
  Write-Host '4/4 Aktualizacja strony'
  Az containerapp update --resource-group $grupa --name $Nazwa --image $obraz | Out-Null
  Write-Host 'Gotowe.'; exit
}

Write-Host '2/4 Baza danych'
$haslo = Tajne 'Wymyśl hasło do bazy (co najmniej 16 znaków: małe i wielkie litery oraz cyfry)'
if ($haslo -cnotmatch '^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z0-9]{16,100}$') { throw 'Hasło: tylko litery i cyfry, co najmniej 16 znaków.' }
$poczta = Tajne 'Wklej Connection string z Azure Communication Services'
Az postgres flexible-server create --resource-group $grupa --name "$Nazwa-baza" --location $Region --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 17 --admin-user kreator --admin-password $haslo --public-access 0.0.0.0 --yes | Out-Null
Az postgres flexible-server db create --resource-group $grupa --server-name "$Nazwa-baza" --name kreator | Out-Null
$baza = "postgres://kreator:$haslo@$Nazwa-baza.postgres.database.azure.com:5432/kreator?sslmode=verify-full"

Write-Host '3/4 Środowisko'
Az containerapp env create --resource-group $grupa --name "$Nazwa-env" --location $Region --enable-workload-profiles true | Out-Null
$domena = Az containerapp env show --resource-group $grupa --name "$Nazwa-env" --query properties.defaultDomain --output tsv
$adres = "https://$Nazwa.$domena"

Write-Host '4/4 Strona'
$rejestr = Az acr credential show --name $Nazwa --query 'passwords[0].value' --output tsv
Az containerapp create --resource-group $grupa --name $Nazwa --environment "$Nazwa-env" --image $obraz `
  --registry-server "$Nazwa.azurecr.io" --registry-username $Nazwa --registry-password $rejestr `
  --cpu 4 --memory 8Gi --min-replicas 0 --max-replicas 1 --ingress external --target-port 3000 `
  --secrets "baza=$baza" "poczta=$poczta" `
  --env-vars "PUBLIC_URL=$adres" 'TRUST_PROXY=1' 'DATABASE_URL=secretref:baza' 'ACS_CONNECTION_STRING=secretref:poczta' "MAIL_FROM=$NadawcaMaili" "OPERATOR_NAME=$Administrator" "OPERATOR_ADDRESS=$AdresAdministratora" "OPERATOR_EMAIL=$EmailAdministratora" | Out-Null
Write-Host "Gotowe: $adres"
