import { z } from "zod";

export const PreInterviewBody = z.object({
  GithubUrl: z.url().refine(
    (url) => {
      const hostname = new URL(url).hostname;
      return hostname === "github.com" || hostname === "www.github.com";
    },
    {
      message: "Must be a GitHub URL",
    },
  ),
});
