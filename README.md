# Kreator CV

Strona do tworzenia CV w PDF: strona główna, konta z potwierdzeniem e-maila, osiem szablonów, tłumaczenie, test odczytu ATS i porównanie CV z ofertą pracy. Porównanie liczy model Qwen3.5-4B, który działa na tym samym serwerze, bez karty graficznej.

## Uruchomienie u siebie

Potrzebny jest Node.js 22 lub nowszy.

    npm install
    npm run model     (raz, pobiera około 2,6 GB; bez tego działa wszystko poza porównaniem z ofertą)
    npm start

Otwórz http://localhost:3000. E-maile nie są wtedy wysyłane: po rejestracji na stronie pojawi się przycisk „Potwierdź konto” (tylko pod adresem localhost), a link jest też w oknie serwera. Dane są w folderze `data`.

Z Dockerem, razem z prawdziwą bazą PostgreSQL:

    docker compose up --build
    docker compose logs strona     (tu są linki z e-maili)

## Azure

Obraz ma w środku stronę, serwer i model. Baza jest osobną usługą, bo dysk kontenera znika przy każdym restarcie.

1. Zainstaluj Azure CLI i Docker Desktop, potem `az login`.
2. W portalu Azure utwórz **Email Communication Service** z domeną zarządzaną przez Azure, a potem **Communication Service** i połącz je (Email, Domains, Connect domain). Skopiuj adres nadawcy (DoNotReply@…) i Connection string (Keys).
3. Sprawdź dozwolone regiony: Policy, Assignments, „Allowed resource deployment regions”.
4. W folderze projektu uruchom `powershell -ExecutionPolicy Bypass -File azure\wdroz.ps1` i odpowiedz na pytania.

Ponowne uruchomienie skryptu wdraża nową wersję kodu. Tłumacza dodasz później zmiennymi `AZURE_TRANSLATOR_KEY` i `AZURE_TRANSLATOR_REGION`.

Koszty: strona wyłącza się, gdy nikt z niej nie korzysta. Darmowa pula Container Apps wystarcza na około 12,5 godziny działania miesięcznie przy 4 vCPU i 8 GB. Liczy się każda wizyta, nie tylko porównania. Pierwsza wizyta po przerwie trwa dłużej. W Azure dla studentów rejestr obrazów i mała baza PostgreSQL są darmowe przez 12 miesięcy. Ustaw budżet z powiadomieniem w Cost Management.

Zostaw `--max-replicas 1`: kolejka porównań i limity prób są w pamięci serwera.

## Przed udostępnieniem innym

- Regulamin (`public/regulamin.html`) i polityka prywatności (`public/prywatnosc.html`) to wzory. Dane administratora wstawiają się ze zmiennych `OPERATOR_*`. Daj je do sprawdzenia komuś, kto zna RODO.
- Po istotnej zmianie dokumentów zmień datę `CONSENT` w `server/auth.js`. Zapisuje się przy zgodzie każdego nowego użytkownika.
- Sekretów nie wrzucaj do repozytorium. Pliki `.env`, `data` i `models` są w `.gitignore`.

## Jak liczony jest procent

Wymagania pochodzą z listy w ogłoszeniu, a gdy jej nie ma, wypisuje je Qwen. Każde jest sprawdzane osobno. Oceny „tak” i „częściowo” liczą się tylko wtedy, gdy podany cytat naprawdę jest w CV. Obowiązkowe wymaganie to 2 punkty, mile widziane 1, spełnione częściowo daje połowę. Poziomy języków porównuje kod.

## Pliki

- `public/`: strony. `kreator.html`, `app.js`, `cv.js` to kreator, `konto.js` to logowanie i ustawienia konta
- `server/`: `auth.js` konta, `cvs.js` zapis CV, `match.js` ocena i polecenia dla modelu, `jobs.js` kolejka, `llm.js` model, `mail.js` e-maile, `db.js` baza
- `test/`: testy, `npm test`

Licencje: Qwen3.5-4B Apache 2.0, fonty SIL OFL 1.1, node-llama-cpp MIT.
