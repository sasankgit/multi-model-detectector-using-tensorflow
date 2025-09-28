import React, { useEffect, useRef, useState } from "react";
import * as blazeface from "@tensorflow-models/blazeface";
import "@tensorflow/tfjs";

export default function HeadCounter() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [model, setModel] = useState(null);
  const [headCount, setHeadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
    async function loadModel() {
      try {
        setIsLoading(true);
        console.log("Loading BlazeFace model...");
        const detector = await blazeface.load();
        setModel(detector);
        console.log("Model loaded successfully");
      } catch (err) {
        console.error("Error loading model:", err);
        setError("Failed to load face detection model");
      } finally {
        setIsLoading(false);
      }
    }
    loadModel();
  }, []);

  useEffect(() => {
    let isMounted = true;
    
    async function setupCamera() {
      try {
        // Check if component is still mounted
        if (!isMounted) return;
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: 600, 
            height: 400,
            facingMode: 'user'
          } 
        });
        
        // Check again after async operation
        if (!isMounted || !videoRef.current) {
          // Stop tracks if component unmounted during setup
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        
        videoRef.current.srcObject = stream;
        
        // Wait for video metadata to load before playing
        videoRef.current.onloadedmetadata = () => {
          if (isMounted && videoRef.current) {
            videoRef.current.play().catch(err => {
              console.warn("Play interrupted:", err);
            });
          }
        };
        
      } catch (err) {
        console.error("Error accessing camera:", err);
        if (isMounted) {
          setError("Failed to access camera. Please allow camera permissions and refresh the page.");
        }
      }
    }
    
    setupCamera();

    return () => {
      isMounted = false;
      // Cleanup camera stream
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, []);

  useEffect(() => {
    let interval;
    let isMounted = true;
    
    if (model && !isLoading && !error && isMounted) {
      setIsDetecting(true);
      interval = setInterval(() => {
        if (isMounted) {
          detectFaces();
        }
      }, 150); // Slightly slower for better stability
    }
    
    return () => {
      isMounted = false;
      if (interval) clearInterval(interval);
      setIsDetecting(false);
    };
  }, [model, isLoading, error]);

  const detectFaces = async () => {
    if (!videoRef.current || !canvasRef.current || !model) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Check if video is ready
    if (video.readyState !== video.HAVE_ENOUGH_DATA) {
      return;
    }
    
    const ctx = canvas.getContext("2d");

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      // Detect faces
      const predictions = await model.estimateFaces(video, false);
      
      // Update head count
      setHeadCount(predictions.length);

      // Draw bounding boxes and labels
      predictions.forEach((prediction, index) => {
        const start = prediction.topLeft;
        const end = prediction.bottomRight;
        const size = [end[0] - start[0], end[1] - start[1]];

        // Draw bounding box
        ctx.strokeStyle = "#00ff00";
        ctx.lineWidth = 2;
        ctx.strokeRect(start[0], start[1], size[0], size[1]);

        // Draw label background
        const label = `Head ${index + 1}`;
        ctx.font = "16px Arial";
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = "rgba(0, 255, 0, 0.7)";
        ctx.fillRect(start[0], start[1] - 25, textWidth + 10, 20);

        // Draw label text
        ctx.fillStyle = "#ffffff";
        ctx.fillText(label, start[0] + 5, start[1] - 10);

        // Draw landmarks (optional - shows key facial points)
        if (prediction.landmarks) {
          ctx.fillStyle = "#ff0000";
          prediction.landmarks.forEach(landmark => {
            ctx.beginPath();
            ctx.arc(landmark[0], landmark[1], 2, 0, 2 * Math.PI);
            ctx.fill();
          });
        }
      });

      // Draw count display
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(10, canvas.height - 50, 200, 40);
      ctx.fillStyle = "#ffffff";
      ctx.font = "20px Arial";
      ctx.fillText(`Total Heads: ${predictions.length}`, 20, canvas.height - 25);

    } catch (err) {
      console.error("Error during face detection:", err);
    }
  };

  const toggleDetection = () => {
    if (isDetecting) {
      setIsDetecting(false);
    } else if (model && !isLoading && !error) {
      setIsDetecting(true);
    }
  };

  if (error) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-red-600 mb-4">Head Counter - Error</h2>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <button 
          onClick={() => window.location.reload()} 
          className="mt-4 bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Multi-Modal Head Counter</h2>
      
      {isLoading && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded mb-4">
          Loading face detection model... This may take a moment.
        </div>
      )}

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          <div className="flex justify-between items-center">
            <span>{error}</span>
            <button 
              onClick={() => {
                setError(null);
                window.location.reload();
              }} 
              className="ml-4 bg-red-500 hover:bg-red-700 text-white font-bold py-1 px-3 rounded text-sm"
            >
              Retry
            </button>
          </div>
          <div className="mt-2 text-sm">
            <p><strong>Troubleshooting:</strong></p>
            <ul className="list-disc list-inside mt-1">
              <li>Make sure to allow camera permissions when prompted</li>
              <li>Close other applications that might be using the camera</li>
              <li>Try refreshing the page</li>
              <li>Check if your camera is working in other applications</li>
            </ul>
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="font-semibold">Status:</span>
          <span className={`px-3 py-1 rounded-full text-sm ${
            isLoading ? 'bg-yellow-200 text-yellow-800' : 
            error ? 'bg-red-200 text-red-800' :
            isDetecting ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-800'
          }`}>
            {isLoading ? 'Loading...' : 
             error ? 'Error' : 
             isDetecting ? 'Detecting' : 'Stopped'}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="font-semibold">Heads Detected:</span>
          <span className="text-2xl font-bold text-blue-600">{headCount}</span>
        </div>

        <button
          onClick={toggleDetection}
          disabled={isLoading || error}
          className={`px-4 py-2 rounded font-semibold ${
            isDetecting 
              ? 'bg-red-500 hover:bg-red-700 text-white' 
              : 'bg-green-500 hover:bg-green-700 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isDetecting ? 'Stop Detection' : 'Start Detection'}
        </button>
      </div>

      <div className="relative">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          width="600" 
          height="400"
          style={{ display: "none" }}
        />
        <canvas 
          ref={canvasRef} 
          width="600" 
          height="400"
          className="border border-gray-300 rounded-lg shadow-lg"
        />
      </div>

      <div className="mt-4 text-sm text-gray-600">
        <h3 className="font-semibold mb-2">Features:</h3>
        <ul className="list-disc list-inside space-y-1">
          <li>Real-time face detection using TensorFlow BlazeFace model</li>
          <li>Accurate head counting with bounding boxes</li>
          <li>Facial landmark detection (red dots)</li>
          <li>Live count display</li>
          <li>Start/stop detection control</li>
        </ul>
      </div>
    </div>
  );
}