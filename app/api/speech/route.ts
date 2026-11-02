import OpenAI from "openai";
import { NextResponse } from "next/server";
export async function POST(request: Request) {
  const { text } = await request.json();
  if (!text || typeof text !== "string") return NextResponse.json({ error: "Texto inválido" }, { status: 400 });
  if (process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID) {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": process.env.ELEVENLABS_API_KEY },
      body: JSON.stringify({ text: text.slice(0, 1800), model_id: "eleven_multilingual_v2", voice_settings: { stability: .52, similarity_boost: .78, style: .25, use_speaker_boost: true } }),
    });
    if (!response.ok) return NextResponse.json({ error: "ElevenLabs no pudo generar el audio. Revisá la clave, el ID de voz y los créditos." }, { status: response.status });
    return new NextResponse(await response.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  }
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "Falta OPENAI_API_KEY" }, { status: 503 });
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const result = await client.audio.speech.create({ model: "gpt-4o-mini-tts", voice: "coral", input: text.slice(0, 1800), instructions: "Habla en español rioplatense, con tono cálido, juvenil y didáctico." });
  return new NextResponse(await result.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
}
