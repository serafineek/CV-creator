# Kreator CV

Strona do tworzenia CV w PDF: strona główna, konta z potwierdzeniem e-maila, dwadzieścia cztery szablony, w tym osiem dla branż i dziesięć dwukolumnowych, tłumaczenie, test odczytu ATS i porównanie CV z ofertą pracy. Porównanie liczy model Qwen3.5-4B, który działa na tym samym serwerze, bez karty graficznej.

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

Strona wdraża się sama: po każdym wypchnięciu na `main` GitHub uruchamia testy, buduje obraz i podmienia stronę na Azure. Postęp widać w zakładce Actions.

Pierwsze uruchomienie, raz:

1. Otwórz https://shell.azure.com, zaloguj się i wybierz **Bash**. Pamięć masowa nie jest potrzebna.
2. Wklej: `git clone https://github.com/serafineek/CV-creator && bash CV-creator/azure/start.sh`
3. Zaloguj się do GitHuba kodem, który pokaże skrypt, i odpowiedz na trzy pytania o administratora danych.

Skrypt zakłada grupę zasobów `kreator-cv`: bazę PostgreSQL, wysyłkę e-maili, magazyn obrazów i stronę w Container Apps. Sam wybiera region, na który pozwala subskrypcja. Jeśli coś go przerwie, uruchom go jeszcze raz. GitHub loguje się do Azure bez hasła, a w repozytorium zapisują się tylko identyfikatory. Hasło do bazy i klucz poczty są w sekretach aplikacji na Azure.

Ustawienia zmienisz w portalu: Container App `kreator-cv`, Containers, Environment variables. Tłumacza dodasz zmiennymi `AZURE_TRANSLATOR_KEY` i `AZURE_TRANSLATOR_REGION`. Wszystko usuniesz poleceniem `az group delete --name kreator-cv`.

Na Azure działają dwie aplikacje: lekka strona `kreator-cv` i serwer modelu `kreator-cv-qwen` (`azure/qwen.bicep`), którego nie widać z internetu. Strona łączy się z nim przez `MODEL_URL`. Bez tej zmiennej model działa w tym samym procesie co strona.

Koszty: obie aplikacje wyłączają się, gdy nikt z nich nie korzysta. Strona po przerwie budzi się szybko, model potrzebuje kilku minut, ale uruchamia się tylko do porównania z ofertą. Darmowa pula Container Apps to około 12 godzin pracy modelu miesięcznie. W Azure dla studentów rejestr obrazów i mała baza PostgreSQL są darmowe przez 12 miesięcy. Ustaw budżet z powiadomieniem w Cost Management.

Zostaw najwyżej jedną replikę (`--max-replicas 1`): kolejka porównań i limity prób są w pamięci serwera.

## Przed udostępnieniem innym

- Regulamin (`public/regulamin.html`) i polityka prywatności (`public/prywatnosc.html`) to wzory. Dane administratora wstawiają się ze zmiennych `OPERATOR_*`. Daj je do sprawdzenia komuś, kto zna RODO.
- Po istotnej zmianie dokumentów zmień datę `CONSENT` w `server/auth.js`. Zapisuje się przy zgodzie każdego nowego użytkownika.
- Sekretów nie wrzucaj do repozytorium. Pliki `.env`, `data` i `models` są w `.gitignore`.

## Wgrywanie gotowego CV

Przycisk „Wgraj swoje CV” czyta PDF z tekstem i pliki .docx (`public/import.js`). Działa w przeglądarce, na stałych regułach, bez AI i bez wysyłania pliku. Tekst, którego nie da się przypisać do pola, trafia do ukrytej sekcji „Do uporządkowania”. Skanów nie odczyta.

## Podgląd pracy modelu

Po zalogowaniu na konto administratora zakładka Oferta pokazuje „Jak to policzono”: pytania do Qwena, jego surowe odpowiedzi i czasy, tylko dla własnych porównań. Administratora wskazuje `ADMIN_EMAIL`, a bez niej `OPERATOR_EMAIL`. Do logów trafiają same kroki, oceny i czasy, bez treści CV i ogłoszeń.

## Jak liczony jest procent

Wymagania pochodzą z listy w ogłoszeniu, a gdy jej nie ma, wypisuje je Qwen. Każde jest sprawdzane osobno. Oceny „tak” i „częściowo” liczą się tylko wtedy, gdy podany cytat naprawdę jest w CV. Obowiązkowe wymaganie to 2 punkty, mile widziane 1, spełnione częściowo daje połowę. Poziomy języków porównuje kod.

## Pliki

- `public/`: strony. `kreator.html`, `app.js`, `cv.js` to kreator, `branze.js` szablony dla branż, `ozdobne.js` szablony dwukolumnowe (układ, rysunek, przykładowa treść), `import.js` odczyt wgranego CV, `konto.js` to logowanie i ustawienia konta
- `server/`: `auth.js` konta, `cvs.js` zapis CV, `match.js` ocena i polecenia dla modelu, `jobs.js` kolejka, `llm.js` model, `model.js` i `remote.js` model na osobnym serwerze, `mail.js` e-maile, `db.js` baza
- `test/`: testy, `npm test`

Licencje: Qwen3.5-4B Apache 2.0, fonty SIL OFL 1.1 (`fonts.js` podstawowe, `fonts-more.js` wczytywane tylko dla szablonów z tych dwóch plików), node-llama-cpp MIT.
