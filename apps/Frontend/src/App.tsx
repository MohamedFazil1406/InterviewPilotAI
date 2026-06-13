import { BrowserRouter, Routes, Route } from "react-router";
import { Form } from "./components/Form";
import { Toaster } from "sonner";
import Interview from "./components/Interview";
import Result from "./components/Result";
import "./index.css";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Form />} />
        <Route path="/interview/:id" element={<Interview />} />
        <Route path="/result/:interviewId" element={<Result />} />
      </Routes>
      <Toaster position="bottom-left" />
    </BrowserRouter>
  );
}

export default App;
