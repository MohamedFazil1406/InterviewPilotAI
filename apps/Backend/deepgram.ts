import dotenv from "dotenv";

dotenv.config();

export async function textToSpeech(text: string) {
  const response = await fetch(
    "https://api.deepgram.com/v1/speak?model=aura-2-thalia-en",
    {
      method: "POST",
      headers: {
        Authorization: `Token ${process.env.DEEPGRAM_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    },
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return Buffer.from(await response.arrayBuffer());
}

export async function speechToText(audioBuffer: Buffer) {
  const response = await fetch(
    "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true",
    {
      method: "POST",
      headers: {
        Authorization: `Token ${process.env.DEEPGRAM_KEY}`,
        "Content-Type": "audio/webm",
      },
      body: audioBuffer,
    },
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data: any = await response.json();

  return data.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "";
}
