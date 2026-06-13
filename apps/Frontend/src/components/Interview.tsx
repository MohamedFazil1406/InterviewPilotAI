import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router";
import axios from "axios";
import { BACKEND_URL } from "@/lib/config";

export default function Interview() {
  const [questionNumber] = useState(1);
  const [isListening, setIsListening] = useState(false);

  const hasPlayed = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);

  const { id } = useParams();

  useEffect(() => {
    const getMicPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

        streamRef.current = stream;
      } catch (error) {
        console.error("Microphone permission denied:", error);
      }
    };

    getMicPermission();
  }, []);

  const startListening = async () => {
    try {
      const stream = streamRef.current;

      if (!stream) {
        console.error("No microphone stream available");
        return;
      }

      setIsListening(true);

      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        try {
          const audioBlob = new Blob(chunks, {
            type: "audio/webm",
          });

          const formData = new FormData();

          formData.append("audio", audioBlob, "answer.webm");

          const response = await axios.post(
            `${BACKEND_URL}/transcribe`,
            formData,
          );

          console.log("Transcript:", response.data);

          // TODO:
          // Send transcript to backend
          // Get next question
          // Play next audio
        } catch (error) {
          console.error(error);
        } finally {
          setIsListening(false);
        }
      };

      recorder.start();

      // TEMPORARY
      // Replace later with Deepgram VAD
      setTimeout(() => {
        recorder.stop();
      }, 10000);
    } catch (error) {
      console.error(error);
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (!id || hasPlayed.current) return;

    hasPlayed.current = true;

    const playQuestion = async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/interview/${id}`, {
          responseType: "blob",
        });

        const audioUrl = URL.createObjectURL(response.data);

        const audio = new Audio(audioUrl);

        audio.onended = async () => {
          URL.revokeObjectURL(audioUrl);

          console.log("AI finished speaking");

          await startListening();
        };

        await audio.play();
      } catch (error) {
        console.error(error);
      }
    };

    playQuestion();
  }, [id]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-5xl p-8">
        <h1 className="text-4xl font-bold">AI Interview</h1>

        <p className="mt-2 text-slate-400">Software Engineer Interview</p>

        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">AI Interviewer</h2>

          <div className="mt-4 rounded-xl bg-slate-800 p-4">
            <p className="text-lg">
              Tell me about yourself and your recent projects.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">Your Response</h2>

          <div className="mt-4">
            {isListening ? (
              <p className="text-green-400">🎙 Listening...</p>
            ) : (
              <p className="text-slate-400">Waiting for AI question...</p>
            )}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="flex justify-between">
            <span>Progress</span>

            <span>{questionNumber}/5</span>
          </div>

          <div className="mt-4 h-3 rounded-full bg-slate-800">
            <div
              className="h-3 rounded-full bg-blue-500"
              style={{
                width: `${(questionNumber / 5) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
