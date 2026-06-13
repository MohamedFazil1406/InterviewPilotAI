import express from "express";
import axios from "axios";
import { PDFParse } from "pdf-parse";
import multer from "multer";
import dotenv from "dotenv";
dotenv.config();
import { PreInterviewBody } from "./types/types";
import cors from "cors";
import { prisma } from "./db";
import { generateInterviewPrompt } from "./prompt";
import { GoogleGenAI } from "@google/genai";
import { textToSpeech, speechToText } from "./deepgram";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_KEY,
});

const app = express();
app.use(express.json());
app.use(cors());
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

app.post("/api/v1/pre-interview", upload.single("Resume"), async (req, res) => {
  const { success, data } = PreInterviewBody.safeParse(req.body);

  if (!success) {
    return res.status(411).json({
      msg: "Incorrect Inputs",
    });
  }

  if (!req.file) {
    return res.status(400).json({
      msg: "Resume is required",
    });
  }

  if (req.file.mimetype !== "application/pdf") {
    return res.status(400).json({
      msg: "Resume must be a PDF",
    });
  }

  try {
    const parser = new PDFParse({
      data: req.file.buffer,
    });
    const pdfData = await parser.getText();

    const githubUrl = data.GithubUrl.endsWith("/")
      ? data.GithubUrl.slice(0, -1)
      : data.GithubUrl;

    const githubUserName = githubUrl.split("/").pop();

    const userRepos = await axios.get(
      `https://api.github.com/users/${githubUserName}/repos`,
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_ACCESS_TOKEN} `,
          Accept: "application/vnd.github+json",
        },
      },
    );

    const filteredUserRepos = userRepos.data.map((repo: any) => ({
      name: repo.name,
      full_name: repo.full_name,
      description: repo.description,
      starCount: repo.stargazers_count,
    }));

    const interview = await prisma.interview.create({
      data: {
        githubMetadata: filteredUserRepos,
        status: "Pre",
      },
    });

    const prompt = generateInterviewPrompt(pdfData.text, filteredUserRepos);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    console.log(response.text);

    const message = await prisma.message.create({
      data: {
        message: response.text ?? "",
        type: "Assistant",
        interview: {
          connect: { id: interview.id },
        },
      },
    });

    return res.json({ id: interview.id, firstQuestion: response.text });
  } catch (err) {
    if (axios.isAxiosError(err)) {
      return res.status(err.response?.status || 500).json({
        msg: err.message,
      });
    }

    return res.status(500).json({
      msg: "Internal Server Error",
    });
  }
});

app.get("/interview/:id", async (req, res) => {
  console.time("db");

  const firstQuestion = await prisma.message.findFirst({
    where: {
      interviewId: req.params.id,
      type: "Assistant",
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  console.timeEnd("db");

  if (!firstQuestion) {
    return res.status(404).json({
      msg: "Question not found",
    });
  }

  console.time("tts");

  const audioBuffer = await textToSpeech(firstQuestion.message);

  console.timeEnd("tts");

  res.setHeader("Content-Type", "audio/mpeg");

  return res.send(audioBuffer);
});

app.post("/transcribe", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        msg: "Audio file is required",
      });
    }

    const transcript = await speechToText(req.file.buffer);

    console.log("Transcript:", transcript);

    return res.json({
      transcript,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      msg: "Failed to transcribe audio",
    });
  }
});

app.listen(process.env.PORT || 3001, () => {
  console.log(`Server is Running SuccessFully on ${process.env.PORT || 3001}`);
});
