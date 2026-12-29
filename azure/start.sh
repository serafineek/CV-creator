#!/usr/bin/env bash
# Zakłada na Azure wszystko, czego potrzebuje strona, i łączy to z repozytorium na GitHubie.
# Uruchom w Azure Cloud Shell (https://shell.azure.com, Bash):  bash azure/start.sh
# Jeśli coś przerwie skrypt, uruchom go jeszcze raz. To, co już powstało, zostaje.
set -euo pipefail
cd "$(dirname "$0")/.."

GRUPA=kreator-cv; APKA=kreator-cv
a() { az "$@" --only-show-errors; }
ma() { a "$@" --output none 2>/dev/null; } # czy taki zasób już jest
krok() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[31mSTOP: %s\033[0m\n' "$*" >&2; exit 1; }
pytaj() { local x=''; while [ -z "$x" ]; do read -r -p "$1: " x; done; printf '%s' "$x"; }

krok '1/7 Konta Azure i GitHub'
SUB=$(a account show --query id --output tsv) || stop 'Zaloguj się: az login'
TENANT=$(a account show --query tenantId --output tsv)
echo "Subskrypcja: $(a account show --query name --output tsv)"
gh auth status >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web
REPO=$(git remote get-url origin | sed -E 's#^.*github\.com[:/]##; s#\.git$##; s#/$##')
INFO=$(gh api "repos/$REPO") || stop "Nie widzę repozytorium $REPO"
[ "$(jq -r '.permissions.admin' <<<"$INFO")" = true ] || stop "Zaloguj się na GitHubie kontem właściciela $REPO (gh auth logout, potem uruchom skrypt ponownie)"
REPO=$(jq -r .full_name <<<"$INFO")
# GitHub podpisuje wdrożenia nazwą i stałym numerem repozytorium (tak jest w repozytoriach założonych po 15 lipca 2026).
KTO=$(jq -r '"repo:\(.owner.login)@\(.owner.id)/\(.name)@\(.id):ref:refs/heads/main"' <<<"$INFO")
echo "Repozytorium: $REPO"
KOD=$(printf %s "$SUB" | sha256sum | cut -c1-8)

NOWA=1; ma containerapp show --resource-group "$GRUPA" --name "$APKA" && NOWA=0
if [ $NOWA = 1 ]; then
  echo; echo 'Te dane pokażą się publicznie w regulaminie i polityce prywatności jako administrator danych.'
  OSOBA=$(pytaj 'Imię i nazwisko'); ADRES=$(pytaj 'Adres do korespondencji'); EMAIL=$(pytaj 'E-mail kontaktowy')
fi

krok '2/7 Włączanie usług (kilka minut za pierwszym razem)'
for p in App ContainerRegistry DBforPostgreSQL OperationalInsights ManagedIdentity Communication; do echo "  Microsoft.$p"; a provider register --namespace "Microsoft.$p" --wait --output none; done
a extension add --name communication --upgrade --yes --output none

krok '3/7 Baza danych (około 5-10 minut)'
if [ "$(a group exists --name "$GRUPA" --output tsv)" = true ]; then REGION=$(a group show --name "$GRUPA" --query location --output tsv); else REGION=''; fi
HASLO="Kr$(openssl rand -hex 20)"
BAZA=$(a postgres flexible-server list --resource-group "$GRUPA" --query "[?state=='Ready'].name | [0]" --output tsv 2>/dev/null || true)
if [ -n "$BAZA" ]; then
  echo '  Baza już jest.'
  [ $NOWA = 0 ] || a postgres flexible-server update --resource-group "$GRUPA" --name "$BAZA" --admin-password "$HASLO" --output none
else
  # Konta studenckie mają listę dozwolonych regionów. Bierzemy ją z zasad subskrypcji i próbujemy po kolei, zaczynając od najbliższych.
  DOZWOLONE=$(a policy assignment list --disable-scope-strict-match --output json | jq -r '[.[].parameters // {} | .[].value | select(type == "array") | .[] | strings | ascii_downcase | gsub(" "; "")] | unique | .[]')
  LISTA=''
  for r in polandcentral germanywestcentral swedencentral austriaeast switzerlandnorth italynorth francecentral norwayeast westeurope northeurope spaincentral belgiumcentral denmarkeast uksouth; do
    if [ -z "$DOZWOLONE" ] || grep -qx "$r" <<<"$DOZWOLONE"; then LISTA="$LISTA $r"; fi
  done
  UDANY=''
  for r in $LISTA; do
    echo "  Próbuję region $r"; BAZA="kreator-cv-$KOD-$r" # nieudana próba potrafi zająć nazwę, więc każda ma własną
    [ -n "$REGION" ] || { a group create --name "$GRUPA" --location "$r" --output none || continue; REGION=$r; }
    if a postgres flexible-server create --resource-group "$GRUPA" --name "$BAZA" --location "$r" --tier Burstable --sku-name Standard_B1ms --storage-size 32 --version 17 --admin-user kreator --admin-password "$HASLO" --public-access 0.0.0.0 --yes --output none; then UDANY=$r; break; fi
  done
  [ -n "$UDANY" ] || stop "Żaden region nie przyjął bazy. Próbowałem:$LISTA. Dozwolone regiony: ${DOZWOLONE//$'\n'/ }"
fi
REGION=$(a postgres flexible-server show --resource-group "$GRUPA" --name "$BAZA" --query location --output tsv | tr -d ' ' | tr '[:upper:]' '[:lower:]')
ma postgres flexible-server db show --resource-group "$GRUPA" --server-name "$BAZA" --name kreator || a postgres flexible-server db create --resource-group "$GRUPA" --server-name "$BAZA" --name kreator --output none
echo "  Region: $REGION"

krok '4/7 Wysyłka e-maili'
P="$APKA-poczta"
ma communication email show --resource-group "$GRUPA" --name "$P" || a communication email create --resource-group "$GRUPA" --name "$P" --location global --data-location Europe --output none
ma communication email domain show --resource-group "$GRUPA" --email-service-name "$P" --domain-name AzureManagedDomain || a communication email domain create --resource-group "$GRUPA" --email-service-name "$P" --domain-name AzureManagedDomain --location global --domain-management AzureManaged --output none
DOMENA=$(a communication email domain show --resource-group "$GRUPA" --email-service-name "$P" --domain-name AzureManagedDomain --output json)
WYSYLKA="$APKA-$KOD"
ma communication show --resource-group "$GRUPA" --name "$WYSYLKA" || a communication create --resource-group "$GRUPA" --name "$WYSYLKA" --location global --data-location Europe --linked-domains "$(jq -r .id <<<"$DOMENA")" --output none
POCZTA=$(a communication list-key --resource-group "$GRUPA" --name "$WYSYLKA" --query primaryConnectionString --output tsv)
NADAWCA="DoNotReply@$(jq -r .fromSenderDomain <<<"$DOMENA")"
echo "  Nadawca: $NADAWCA"

krok '5/7 Serwer strony, magazyn obrazów i uprawnienia'
SRODOWISKO=$(a containerapp env list --resource-group "$GRUPA" --query "[?properties.provisioningState=='Succeeded'].name | [0]" --output tsv)
if [ -z "$SRODOWISKO" ]; then
  # Nie każdy region ma i bazę, i serwer strony, więc serwer może stanąć w innym kraju niż baza.
  for r in "$REGION" germanywestcentral belgiumcentral spaincentral austriaeast swedencentral polandcentral; do
    echo "  Próbuję region $r"
    if a containerapp env create --resource-group "$GRUPA" --name "$APKA-$r" --location "$r" --enable-workload-profiles true --output none; then SRODOWISKO="$APKA-$r"; break; fi
  done
  [ -n "$SRODOWISKO" ] || stop 'Żaden region nie przyjął serwera strony.'
fi
REGION=$(a containerapp env show --resource-group "$GRUPA" --name "$SRODOWISKO" --query location --output tsv | tr -d ' ' | tr '[:upper:]' '[:lower:]')
REJESTR="cv$KOD$REGION" # obok serwera, bo pobiera on z magazynu 2,7 GB przy każdym starcie
echo "  Region: $REGION"
ma acr show --name "$REJESTR" || a acr create --resource-group "$GRUPA" --name "$REJESTR" --location "$REGION" --sku Standard --output none
for t in wdrozenia strona; do ma identity show --resource-group "$GRUPA" --name "$APKA-$t" || a identity create --resource-group "$GRUPA" --name "$APKA-$t" --location "$REGION" --output none; done
# GitHub loguje się bez hasła, i tylko z gałęzi main tego repozytorium.
a identity federated-credential create --resource-group "$GRUPA" --identity-name "$APKA-wdrozenia" --name github-main --issuer https://token.actions.githubusercontent.com --subject "$KTO" --audiences api://AzureADTokenExchange --output none
rola() { # tożsamość, rola, zakres; świeża tożsamość bywa niewidoczna przez chwilę
  local kto; kto=$(a identity show --resource-group "$GRUPA" --name "$1" --query principalId --output tsv)
  for _ in 1 2 3 4 5 6; do a role assignment create --assignee-object-id "$kto" --assignee-principal-type ServicePrincipal --role "$2" --scope "$3" --output none && return; sleep "${PRZERWA:-15}"; done
  stop "Nie udało się nadać roli $2. Potrzebujesz roli Owner w tej subskrypcji."
}
rola "$APKA-wdrozenia" Contributor "$(a group show --name "$GRUPA" --query id --output tsv)"
rola "$APKA-strona" AcrPull "$(a acr show --name "$REJESTR" --query id --output tsv)"

krok '6/7 Strona'
STRONA="https://$APKA.$(a containerapp env show --resource-group "$GRUPA" --name "$SRODOWISKO" --query properties.defaultDomain --output tsv)"
ID=$(a identity show --resource-group "$GRUPA" --name "$APKA-strona" --query id --output tsv)
if [ $NOWA = 1 ]; then
  # Na start obraz zastępczy Microsoftu. Właściwą stronę wgra pierwsze wdrożenie z GitHuba.
  a containerapp create --resource-group "$GRUPA" --name "$APKA" --environment "$SRODOWISKO" --image mcr.microsoft.com/k8se/quickstart:latest \
    --cpu 0.5 --memory 1Gi --min-replicas 0 --max-replicas 1 --ingress external --target-port 80 --user-assigned "$ID" \
    --secrets "baza=postgres://kreator:$HASLO@$BAZA.postgres.database.azure.com:5432/kreator?sslmode=verify-full" "poczta=$POCZTA" \
    --env-vars "PUBLIC_URL=$STRONA" TRUST_PROXY=1 DATABASE_URL=secretref:baza ACS_CONNECTION_STRING=secretref:poczta "MAIL_FROM=$NADAWCA" "OPERATOR_NAME=$OSOBA" "OPERATOR_ADDRESS=$ADRES" "OPERATOR_EMAIL=$EMAIL" --output none
fi
a containerapp registry set --resource-group "$GRUPA" --name "$APKA" --server "$REJESTR.azurecr.io" --identity "$ID" --output none

krok '7/7 Połączenie z GitHubem i pierwsze wdrożenie'
CLIENT=$(a identity show --resource-group "$GRUPA" --name "$APKA-wdrozenia" --query clientId --output tsv)
ustaw() { gh variable set "$1" --repo "$REPO" --body "$2"; } # to identyfikatory, nie hasła
ustaw AZURE_CLIENT_ID "$CLIENT"; ustaw AZURE_TENANT_ID "$TENANT"; ustaw AZURE_SUBSCRIPTION_ID "$SUB"
ustaw AZURE_GROUP "$GRUPA"; ustaw AZURE_APP "$APKA"; ustaw AZURE_REGISTRY "$REJESTR"; ustaw SITE_URL "$STRONA"
gh workflow run azure.yml --repo "$REPO" --ref main

printf '\n\033[1mGotowe.\033[0m Pierwsze wdrożenie właśnie ruszyło i potrwa około 15-20 minut.\nPostęp: https://github.com/%s/actions\nStrona: %s\n' "$REPO" "$STRONA"
