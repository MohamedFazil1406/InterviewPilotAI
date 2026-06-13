import { useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "../components/ui/field";
import { BACKEND_URL } from "@/lib/config";
import { toast } from "sonner";
import axios from "axios";
import { useNavigate } from "react-router";

export function Form() {
  const [github, setGithub] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit() {
    if (!github.trim()) {
      toast("GitHub URL is required", {
        position: "top-center",
      });
      return;
    }

    if (!resume) {
      toast("Resume is required", {
        position: "top-center",
      });
      return;
    }
    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("GithubUrl", github);
      formData.append("Resume", resume);

      const response = await axios.post(
        `${BACKEND_URL}/api/v1/pre-interview`,
        formData,
      );

      navigate(`/interview/${response.data.id}`);

      console.log(response.data);

      toast("Interview data processed successfully");
    } catch (err) {
      console.error(err);

      toast("Something went wrong", {
        position: "top-center",
      });
    }
  }

  return (
    <div className="h-screen w-screen flex justify-center items-center">
      <div>
        <h1 className="scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance">
          InterviewPilot KickStart
        </h1>
        <div className="p-2 ">
          <Field>
            <FieldLabel className="text-lg font-semibold">Github</FieldLabel>
            <Input
              placeholder="Github Url"
              className="shadow-2xl border-black"
              onChange={(e) => {
                setGithub(e.target.value);
              }}
              value={github}
            />
          </Field>
        </div>
        <div className="p-2">
          <Field>
            <FieldLabel className="text-lg font-semibold">
              Your Resume
            </FieldLabel>
            <Input
              type="file"
              accept=".pdf"
              placeholder="Your Resume"
              className="sahdow-2xl border-black"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setResume(file);
              }}
            />
          </Field>
        </div>

        <div className="flex justify-center p-4">
          <Button disabled={loading} onClick={onSubmit}>
            {loading ? "Starting interview ..." : "Start Interview"}
          </Button>
        </div>
      </div>
    </div>
  );
}
