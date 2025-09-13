import React, { useState } from "react";
import ObjectDetection from "./pages/ObjectDetection";
import TextDetection from "./pages/TextDetection";
import HeadCounter from "./pages/HeadCounter";

export default function App() {
  const [mode, setMode] = useState("object"); // object | text | head

  return (
    <div style={{ textAlign: "center" }}>
      <h2>Multi-Mode Detection System</h2>
      <div>
        <button onClick={() => setMode("object")}>Object Detection</button>
        <button onClick={() => setMode("text")}>Text Detection</button>
        <button onClick={() => setMode("head")}>Head Counter</button>
      </div>

      {mode === "object" && <ObjectDetection />}
      {mode === "text" && <TextDetection />}
      {mode === "head" && <HeadCounter />}
    </div>
  );
}
