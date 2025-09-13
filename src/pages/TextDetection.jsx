import React, { useEffect, useRef, useState } from "react";
import Tesseract from "tesseract.js";

export default function TextDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [detectedText, setDetectedText] = useState("");

  useEffect(() => {
    async function setupCamera() {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
    setupCamera();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => captureAndRead(), 2000); // every 2s
    return () => clearInterval(interval);
  }, []);

  const captureAndRead = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const { data: { text } } = await Tesseract.recognize(canvas, "eng");
    setDetectedText(text.trim());
  };

  return (
    <div style={{ display: "flex", gap: "20px", justifyContent: "center" }}>
      {/* Left side: Detected Text */}
      <div style={{ width: "300px", textAlign: "left", border: "1px solid gray", padding: "10px" }}>
        <h3>Detected Text</h3>
        <pre>{detectedText || "Reading..."}</pre>
      </div>

      {/* Right side: Live Camera */}
      <div>
        <h3>Camera Feed</h3>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          width="400"
          height="300"
          style={{ border: "1px solid black" }}
        />
        <canvas ref={canvasRef} width="400" height="300" style={{ display: "none" }} />
      </div>
    </div>
  );
}
