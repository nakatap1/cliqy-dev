import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { ClassifyRequest, ClassifyResponse } from "@/types";

// Model i limit tokenów są zablokowane — nie zmieniaj tych stałych.
const MODEL = "gpt-4o-mini" as const;
//const MODEL = "llama3" as const;
const MAX_TOKENS = 300;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// const openai = new OpenAI({
//   apiKey: "ollama",
//   baseURL: "http://localhost:11434/v1",
// });

export async function POST(
  req: Request,
): Promise<NextResponse<ClassifyResponse | { error: string }>> {
  let body: ClassifyRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Nieprawidłowy format JSON w treści zapytania." },
      { status: 400 },
    );
  }

  try {
    if (!body.message || !body.company) {
      return NextResponse.json(
        { error: 'Pola "message" i "company" są wymagane.' },
        { status: 400 },
      );
    }

    const systemPrompt = [
      "Jesteś asystentem klasyfikującym wiadomości klientów. Otrzymasz wiadomość od klienta oraz nazwę firmy.",
      "",
      "Twoim zadaniem jest:",
      "1. Sklasyfikować wiadomość do jednej z kategorii:",
      '   - "zamówienie" — klient chce złożyć zamówienie, pyta o produkty, usługi, ceny, dostępność',
      '   - "pytanie" — klient zadaje ogólne pytanie, prosi o informacje, wyjaśnienie',
      '   - "reklamacja" — klient zgłasza problem, skargę, reklamację, chce zwrotu lub rekompensaty',
      '   - "spam" — wiadomość nie dotyczy firmy, jest bezsensowna, marketingowa lub phishingowa',
      "2. Określić priorytet na podstawie pilności i wagi:",
      '   - "high" — sprawa pilna, wymaga natychmiastowej reakcji',
      '   - "medium" — standardowa sprawa do obsłużenia w normalnym trybie',
      '   - "low" — niski priorytet, może poczekać',
      "3. Wygenerować draft_reply — zwięzły, profesjonalny szkic odpowiedzi po polsku, dopasowany do charakteru firmy i kategorii.",
      "   Odpowiedź musi brzmieć naturalnie i być gotowa do wysłania.",
      "4. Oszacować confidence — pewność klasyfikacji jako liczbę zmiennoprzecinkową od 0 do 1.",
    ].join("\n");

    const completion = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Firma: ${body.company}\n\nWiadomość klienta: ${body.message}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "classification",
          strict: true,
          schema: {
            type: "object",
            properties: {
              category: {
                type: "string",
                enum: ["zamówienie", "pytanie", "reklamacja", "spam"],
              },
              priority: {
                type: "string",
                enum: ["high", "medium", "low"],
              },
              draft_reply: {
                type: "string",
              },
              confidence: {
                type: "number",
              },
            },
            required: ["category", "priority", "draft_reply", "confidence"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "Nie udało się uzyskać odpowiedzi z modelu." },
        { status: 500 },
      );
    }

    const parsed = JSON.parse(content) as ClassifyResponse;

    const validCategories: ClassifyResponse["category"][] = [
      "zamówienie",
      "pytanie",
      "reklamacja",
      "spam",
    ];
    const validPriorities: ClassifyResponse["priority"][] = [
      "high",
      "medium",
      "low",
    ];

    if (!validCategories.includes(parsed.category)) {
      return NextResponse.json(
        { error: "Nieprawidłowa kategoria." },
        { status: 500 },
      );
    }
    if (!validPriorities.includes(parsed.priority)) {
      return NextResponse.json(
        { error: "Nieprawidłowy priorytet." },
        { status: 500 },
      );
    }
    if (
      typeof parsed.confidence !== "number" ||
      parsed.confidence < 0 ||
      parsed.confidence > 1
    ) {
      return NextResponse.json(
        { error: "Nieprawidłowa wartość confidence." },
        { status: 500 },
      );
    }
    if (typeof parsed.draft_reply !== "string" || !parsed.draft_reply.trim()) {
      return NextResponse.json({ error: "Brak draft_reply." }, { status: 500 });
    }

    return NextResponse.json({
      category: parsed.category,
      priority: parsed.priority,
      draft_reply: parsed.draft_reply.trim(),
      confidence: Math.max(0, Math.min(1, parsed.confidence)),
    } satisfies ClassifyResponse);
  } catch (error) {
    return NextResponse.json(
      { error: "Wewnętrzny błąd serwera." },
      { status: 500 },
    );
  }
}
