import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "../../../lib/db";

const input = z.object({ question: z.string().trim().min(2).max(600), conversationId: z.string().optional() });
const system = `Sos MendIA, guía virtual de Ciencias Naturales de Mendoza para una feria escolar de 4.º 2.ª de la Escuela N.º 4-174 Joaquín Salvador Lavado. Respondé siempre en español rioplatense, cálido, claro y breve (máximo 120 palabras). Priorizá contenidos de agua, acequias, nieve, glaciares, clima, Zonda, granizo, aluviones, flora, fauna, residuos, reciclaje, ecosistemas y energía. Relacioná con Mendoza cuando corresponda. Nunca inventes cifras, normas, enlaces o fuentes: si no estás seguro, decí que hay que verificarlo con un organismo científico u oficial. No atiendas temas ajenos ni datos personales.`;
const ignored = new Set(["a","al","algo","ante","como","con","de","del","el","en","es","esta","este","la","las","lo","los","me","mi","para","por","que","se","si","son","un","una","y","yo"]);
function keywords(text: string) { return [...new Set(text.toLocaleLowerCase("es-AR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zñ0-9 ]/g, " ").split(/\s+/).filter(word => word.length > 2 && !ignored.has(word)))]; }
function normalizeQuestion(text: string) { return text.toLocaleLowerCase("es-AR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zñ0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
function similarity(a: string[], b: string[]) { const A = new Set(a), B = new Set(b); const common = [...A].filter(word => B.has(word)).length; return common / Math.max(1, Math.min(A.size, B.size)); }
const memoryCache = globalThis as unknown as { mendiaCache?: Map<string, { answer: string; keywords: string[] }> };
const fallbackCache = memoryCache.mendiaCache ?? new Map<string, { answer: string; keywords: string[] }>();
memoryCache.mendiaCache = fallbackCache;

async function askGroq(question: string) {
  if (!process.env.GROQ_API_KEY) throw new Error("Falta GROQ_API_KEY en el servidor.");
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: JSON.stringify({ model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b", temperature: .25, max_tokens: 350, messages: [{ role: "system", content: system }, { role: "user", content: question }] }) });
  if (!response.ok) throw new Error("Groq no pudo responder en este momento.");
  const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
  return payload.choices?.[0]?.message?.content?.trim() || "No pude preparar una respuesta.";
}

export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Escribí una pregunta de entre 2 y 600 caracteres." }, { status: 400 });
  const { question } = parsed.data; const normalizedQuestion = normalizeQuestion(question); const questionKeywords = keywords(question); let conversationId = parsed.data.conversationId;
  try {
    const db = getDb();
    if (!conversationId) { conversationId = crypto.randomUUID(); if (db) await db.execute("INSERT INTO conversations (id) VALUES (?)", [conversationId]); }
    if (db) { const [found] = await db.execute("SELECT id FROM conversations WHERE id = ?", [conversationId]); if (!(found as unknown[]).length) return NextResponse.json({ error: "La conversación no existe." }, { status: 404 }); await db.execute("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'USER', ?)", [conversationId, question]); }
    let answer = ""; let cached = false;
    if (db) {
      const [exactRows] = await db.execute("SELECT id, answer FROM knowledge_cache WHERE normalized_question = ? LIMIT 1", [normalizedQuestion]);
      const exact = (exactRows as { id: number; answer: string }[])[0];
      if (exact) { answer = exact.answer; cached = true; await db.execute("UPDATE knowledge_cache SET last_used_at = CURRENT_TIMESTAMP, uses_count = uses_count + 1 WHERE id = ?", [exact.id]); }
      const [rows] = cached ? [[]] : await db.query("SELECT id, answer, keywords FROM knowledge_cache ORDER BY last_used_at DESC LIMIT 250");
      const match = (rows as { id: number; answer: string; keywords: string }[]).map(row => ({ ...row, score: similarity(questionKeywords, row.keywords.split(" ")) })).sort((a,b) => b.score-a.score)[0];
      if (match && match.score >= .65) { answer = match.answer; cached = true; await db.execute("UPDATE knowledge_cache SET last_used_at = CURRENT_TIMESTAMP, uses_count = uses_count + 1 WHERE id = ?", [match.id]); }
    }
    if (!cached && fallbackCache.has(normalizedQuestion)) { answer = fallbackCache.get(normalizedQuestion)!.answer; cached = true; }
    if (!cached) { const similar = [...fallbackCache.values()].map(entry => ({ entry, score: similarity(questionKeywords, entry.keywords) })).sort((a,b) => b.score-a.score)[0]; if (similar && similar.score >= .65) { answer = similar.entry.answer; cached = true; } }
    if (!cached) { answer = await askGroq(question); fallbackCache.set(normalizedQuestion, { answer, keywords: questionKeywords }); if (db) await db.execute("INSERT INTO knowledge_cache (question, normalized_question, answer, keywords) VALUES (?, ?, ?, ?)", [question, normalizedQuestion, answer, questionKeywords.join(" ")]); }
    if (db) await db.execute("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'ASSISTANT', ?)", [conversationId, answer]);
    return NextResponse.json({ conversationId, answer, sources: [], cached });
  } catch (error) { console.error(error); return NextResponse.json({ error: error instanceof Error ? error.message : "No pude responder ahora." }, { status: 500 }); }
}
