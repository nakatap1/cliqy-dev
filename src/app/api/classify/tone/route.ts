import { NextResponse } from "next/server";
import OpenAI from "openai";

const MODEL = "gpt-4o-mini" as const;
//const MODEL = "llama3" as const;
const MAX_TOKENS = 300;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// const openai = new OpenAI({
//   apiKey: "ollama",
//   baseURL: "http://localhost:11434/v1",
// });

const TONE_INSTRUCTIONS: Record<string, string> = {
  formalny:
    "Przekształć odpowiedź na bardzo formalną, profesjonalną. Używaj zwrotów grzecznościowych (Szanowny Panie/Pani, z poważaniem). Zachowaj dystans i biznesowy ton.",
  luzny:
    "Przekształć odpowiedź na luźną, przyjazną, swobodną. Używaj prostego, codziennego języka. Możesz użyć emotikon lub wykrzykników dla ciepłego tonu.",
  skrocony:
    "Skróć odpowiedź do absolutnego minimum — maksymalnie 1–2 krótkie zdania. Zachowaj tylko najważniejsze informacje. Żadnych ozdobników.",
};

export async function POST(req: Request) {
  let body: {
    message?: string;
    company?: string;
    current_draft?: string;
    tone?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Nieprawidłowy format JSON." },
      { status: 400 },
    );
  }

  try {
    const { message, company, current_draft, tone } = body;

    if (!message || !company || !tone) {
      return NextResponse.json(
        { error: 'Pola "message", "company" i "tone" są wymagane.' },
        { status: 400 },
      );
    }

    if (!["formalny", "luzny", "skrocony"].includes(tone)) {
      return NextResponse.json(
        { error: "Nieprawidłowy ton. Dozwolone: formalny, luzny, skrocony." },
        { status: 400 },
      );
    }

    const instruction = TONE_INSTRUCTIONS[tone];

    const completion = await openai.chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [
        {
          role: "system",
          content: [
            `Jesteś asystentem piszącym odpowiedzi dla firmy "${company}".`,
            instruction,
            "Odpowiadaj wyłącznie po polsku. Zwróć sam tekst odpowiedzi, bez dodatkowych wyjaśnień.",
          ].join("\n"),
        },
        {
          role: "user",
          content: [
            `Oryginalna wiadomość klienta: ${message}`,
            current_draft ? `Aktualny draft odpowiedzi: ${current_draft}` : "",
            `Wygeneruj nową wersję draftu odpowiedzi w tonie: ${tone}.`,
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
    });

    const draft_reply = completion.choices[0]?.message?.content;
    if (!draft_reply) {
      return NextResponse.json(
        { error: "Nie udało się wygenerować odpowiedzi." },
        { status: 500 },
      );
    }

    return NextResponse.json({ draft_reply: draft_reply.trim() });
  } catch (error) {
    console.error("[POST /api/classify/tone]", error);
    return NextResponse.json(
      { error: "Wewnętrzny błąd serwera." },
      { status: 500 },
    );
  }
}
