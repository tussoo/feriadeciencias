# MendIA

Aplicación para la Feria de Ciencias: personaje 3D que conversa sobre Ciencias Naturales y Mendoza.

## Puesta en marcha

1. Copiá `.env.example` como `.env` y completá `DATABASE_URL` con una base MySQL vacía y `OPENAI_API_KEY`.
2. Ejecutá el script `database/schema.sql` en MySQL para crear las tablas.
3. Ejecutá `npm run dev` y abrí `http://localhost:3000`.

Sin clave de OpenAI, MendIA muestra un modo demostración y mantiene la interfaz, el avatar 3D y el almacenamiento MySQL listos. Por defecto la voz es gratuita y se genera en el navegador: MendIA prioriza Microsoft Elena Online (Natural) en español argentino y, si no está instalada, otras voces femeninas españolas de Microsoft o Google.

### Voz ElevenLabs (opcional, tiene prioridad)

Para usar Jessa u otra voz de ElevenLabs, agregá `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID` a `.env`. MendIA elegirá ElevenLabs automáticamente cuando ambas variables estén presentes; las claves quedan sólo del lado del servidor.

Para no consumir créditos, `NEXT_PUBLIC_USE_PREMIUM_TTS` queda en `false` por defecto y MendIA usa la voz femenina gratuita del navegador. Si en el futuro la cambiás a `true`, intentará ElevenLabs; ante falta de créditos o error, vuelve automáticamente a la voz gratuita.

## Qué contiene

- Avatar WebGL 3D en tiempo real con flotación, parpadeo, movimiento de boca y rotación con el mouse/tacto.
- Chat con contexto pedagógico de Mendoza, validación de entradas y memoria por conversación en MySQL.
- Voz mediante `/api/speech` y respuesta mediante `/api/chat`; la clave queda siempre en servidor.
- Referencia visual IA original en `public/assets/mendia-reference.png` para futuras mejoras de modelado/rig 3D profesional.
