import React, { useEffect, useRef, useState } from "react";
import * as faceLandmarksDetection from "@tensorflow-models/face-landmarks-detection";
import "@tensorflow/tfjs";

export default function HeadCounter() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [model, setModel] = useState(null);

  useEffect(() => {
    async function loadModel() {
      const detector = await faceLandmarksDetection.createDetector(
        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
        {
          runtime: "tfjs",
          refineLandmarks: true,
        }
      );
      setModel(detector);
    }
    loadModel();
  }, []);

  useEffect(() => {
    async function setupCamera() {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
    setupCamera();
  }, []);

  useEffect(() => {
    let interval;
    if (model) {
      interval = setInterval(() => detectFaces(), 200);
    }
    return () => clearInterval(interval);
  }, [model]);

  const detectFaces = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const faces = await model.estimateFaces(video);

    faces.forEach(face => {
      const [x, y] = face.box.topLeft;
      const [x2, y2] = face.box.bottomRight;
      ctx.beginPath();
      ctx.rect(x, y, x2 - x, y2 - y);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "green";
      ctx.stroke();
      ctx.fillStyle = "green";
      ctx.fillText("Head", x, y > 10 ? y - 5 : 10);
    });

    ctx.fillStyle = "green";
    ctx.fillText(`Total Heads: ${faces.length}`, 10, canvas.height - 10);
  };

  return (
    <div>
      <h3>Head Counter (FaceMesh)</h3>
      <video ref={videoRef} autoPlay playsInline muted width="600" height="400" style={{ display: "none" }} />
      <canvas ref={canvasRef} width="600" height="400" />
    </div>
  );
}
