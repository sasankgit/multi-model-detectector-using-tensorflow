import React, { useEffect, useRef, useState } from "react";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs";

export default function ObjectDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [model, setModel] = useState(null);

  useEffect(() => {
    async function loadModel() {
      const loadedModel = await cocoSsd.load();
      setModel(loadedModel);
    }
    loadModel();
  }, []);

  useEffect(() => {
    async function setupCamera() {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoRef.current.srcObject = stream;
        await videoRef.current.play(); // 🔑 ensures playback
      }
    }
    setupCamera();
  }, []);

  useEffect(() => {
    let interval;
    if (model) {
      interval = setInterval(() => detectFrame(), 200);
    }
    return () => clearInterval(interval);
  }, [model]);

  const detectFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const predictions = await model.detect(video);
    predictions.forEach(pred => {
      ctx.beginPath();
      ctx.rect(...pred.bbox);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "red";
      ctx.stroke();
      ctx.fillStyle = "red";
      ctx.fillText(pred.class, pred.bbox[0], pred.bbox[1] > 10 ? pred.bbox[1] - 5 : 10);
    });
  };

  return (
    <div>
      <h3>Object Detection</h3>
      <video ref={videoRef} autoPlay playsInline muted width="600" height="400" style={{ display: "none" }} />
      <canvas ref={canvasRef} width="600" height="400" />
    </div>
  );
}
