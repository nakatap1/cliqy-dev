## Krok 3 — co zrobiłem/am i dlaczego

Zrobiłem do każdego draftu możliwość jego edycji. Operator widzi draft, ale jeśli uzna, że jest za mało formalny, długi lub
sztywny to po kliknięciu w odpowiedni przycisk agent podmienia draft na inną wersję możliwą do zatwierdzenia/edycji/odrzucenia.
Nie wybrałem proponowanych, bo wydawały się dla mnie zbyt populistyczne.

## AI — jak używałem/am narzędzi

- Narzędzia: Gemini 3.5 PRO oraz Claude Sonnet 4.6 (thinking), Deepseek V4 Pro (kodowanie), ollama (lokalne testy - model llama3), Invoke-RestMethod (testowanie endpointów)
- Prompt który zadziałał najlepiej: Pierwsze prompt do deepseeka, aby zrozumiał kontekst całej aplikacji:
  "
  Działasz jako doświadczony programista Next.js i TypeScript.

Zadanie: Zaimplementuj endpoint klasyfikacji w pliku `src/app/api/classify/route.ts` (Next.js App Router).

Wejście (POST):
{ "message": "string", "company": "string" }

Wyjście (JSON):
{
"category": "zamówienie" | "pytanie" | "reklamacja" | "spam",
"priority": "high" | "medium" | "low",
"draft_reply": "string",
"confidence": number (0.0 - 1.0)
}

Kryteria akceptacji:

1. Zwróć status 400 (Bad Request), jeśli `message` lub `company` są puste, równe null lub undefined.
2. Zaimplementuj logikę klasyfikacji. Masz podpięte podpięte API OpenAI, więc użyj Structured Outputs. Traf w te 4 kategorie i generuj sensowny draft_reply po polsku dopasowany do kontekstu firmy.
3. Upewnij się, że `draft_reply` jest zawsze po polsku, brzmi profesjonalnie i naturalnie.
4. Użyj istniejących typów z `src/types/index.ts`.
5. Upewnij się, że pole `confidence` jest liczbą od 0 do 1.

Napisz czysty, bezpieczny kod z obsługą błędów (try-catch) i odpowiednimi nagłówkami.
"

- Gdzie AI się pomylił/a i co poprawiłem/am ręcznie:

1. Źle określił port aplikacji - Next wyraźnie napisał, że 3000 jest zajęty i aplikacje uruchamia na 3001, jednak agent AI na siłę próbował uruchamiać na 3000 przez co dostawał no output.
2. Przy dobraniu klucza do open_ai próbował sprawdzać czy na pewno openai nie jest nullem (gdyby był by zwrócił sam błąd, usunąłem tą zmianę)
3. Dodałem samodzielnie dwie wersje do modelu openai. Jedna to zakomentowana moja lokalna llama3 (nie miałem środków, a musiałbym doładować niby 5$ co najmniej). Dlatego zainstalowałem ollama na komputerze i uruchomiłem bez problemu. Przykładowy output:

PS C:\Users\patry> Invoke-RestMethod -Uri http://localhost:3001/api/classify -Method Post -Body '{"message":"KUP TANIO 90% ZNIŻKI KLIKNIJ!!!","company":"Sklep24.pl"}' -ContentType "application/json" | ConvertTo-Json
{
"category": "spam",
"priority": "low",
"draft_reply": "BÄ\u0085dÅºmi prosimy na powaÅ¼niejszym tonie. Nasz sklep Sklep24.pl nie posiada zniÅ¼ek o 90% na kaÅ¼dy artykuÅ. Prosimy, zadawaj pytania w naturalny sposÃ³b bez wykorzystywania gwiazdek i wielkich liter. BÄdziemy wdziÄczni za Twoje podejÅcie do komunikacji.",
"confidence": 0.9
}

Druga to metoda dodana już w kodzie.

- Szacowany udział AI w kodzie: 85% wygenerowane, 15% napisane ręcznie
