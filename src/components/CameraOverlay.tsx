import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Scan, VideoOff, Loader2 } from "lucide-react";
import * as faceapi from "face-api.js";
import { useFaceDetection } from "@/hooks/useFaceDetection";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { getAllPeople, Person } from "@/lib/personStore";
import FaceBoxCard from "./FaceBoxCard";
import SubtitleOverlay from "./SubtitleOverlay";

const CameraOverlay = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [videoSize, setVideoSize] = useState({ width: 640, height: 480 });
  const [matchedPeople, setMatchedPeople] = useState<Map<number, Person | null>>(new Map());

  const { detectedFaces, isModelLoaded, loadingStatus, startDetection, stopDetection } = useFaceDetection();
  const { isListening, transcript, interimTranscript, startListening, stopListening, supported: speechSupported } = useSpeechRecognition();

  // Load latest people from store every time component mounts or renders
  const knownPeopleList = getAllPeople();
  const people = useRef<Person[]>(knownPeopleList);
  
  useEffect(() => {
    people.current = getAllPeople();
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
        setCameraError(null);

        // Get actual video dimensions
        const { videoWidth, videoHeight } = videoRef.current;
        if (videoWidth && videoHeight) {
          setVideoSize({ width: videoWidth, height: videoHeight });
        }
      }
    } catch (err: any) {
      setCameraError(err.message || "Camera access denied");
    }
  }, []);

  // Start detection when camera and model are ready
  useEffect(() => {
    if (cameraActive && isModelLoaded && videoRef.current) {
      startDetection(videoRef.current);
    }
    return () => stopDetection();
  }, [cameraActive, isModelLoaded, startDetection, stopDetection]);

  // Track container size
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Match detected faces to known people using true descriptor matching
  useEffect(() => {
    const newMatches = new Map<number, Person | null>();
    const activeKnownPeople = people.current;
    const DISTANCE_THRESHOLD = 0.55; // Lower is stricter

    detectedFaces.forEach((face, idx) => {
      let bestMatch: Person | null = null;
      let minDistance = DISTANCE_THRESHOLD;

      if (face.descriptor) {
        activeKnownPeople.forEach((person) => {
          if (person.faceDescriptor && person.faceDescriptor.length > 0) {
            // Restore Float32Array from saved standard array
            const storedDescriptor = new Float32Array(person.faceDescriptor);
            const distance = faceapi.euclideanDistance(face.descriptor!, storedDescriptor);
            
            if (distance < minDistance) {
              minDistance = distance;
              bestMatch = person;
            }
          }
        });
      }
      newMatches.set(idx, bestMatch);
    });
    setMatchedPeople(newMatches);
  }, [detectedFaces]);

  // Auto-start camera
  useEffect(() => {
    startCamera();
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
    };
  }, [startCamera]);

  // Auto-start speech
  useEffect(() => {
    if (speechSupported && cameraActive) {
      startListening();
    }
    return () => stopListening();
  }, [speechSupported, cameraActive]);

  const toggleSpeech = () => {
    if (isListening) stopListening();
    else startListening();
  };

  return (
    <div ref={containerRef} className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-foreground/95">
      {/* Video feed */}
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        playsInline
        muted
        style={{ transform: "scaleX(-1)" }} // Mirror for selfie
      />

      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-foreground/20 via-transparent to-foreground/40" />

      {/* Loading state */}
      <AnimatePresence>
        {(!isModelLoaded || !cameraActive) && !cameraError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-foreground/80 backdrop-blur-md"
          >
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-caption text-primary-foreground/70">{loadingStatus}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera error */}
      {cameraError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-foreground/90">
          <VideoOff className="h-10 w-10 text-destructive" />
          <p className="text-caption text-primary-foreground/70 text-center px-6">
            Camera access needed for face recognition
          </p>
          <button
            onClick={startCamera}
            className="glass-button mt-2 text-caption text-primary"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Status bar */}
      <div className="relative z-10 flex items-center justify-between p-4">
        <div className="flex items-center gap-2 rounded-full bg-foreground/40 px-3 py-1.5 backdrop-blur-md">
          <Camera className="h-3.5 w-3.5 text-primary-foreground" />
          <span className="text-[11px] font-medium text-primary-foreground">
            {!cameraActive
              ? "Starting camera..."
              : !isModelLoaded
              ? "Loading AI..."
              : detectedFaces.length > 0
              ? `${detectedFaces.length} face${detectedFaces.length > 1 ? "s" : ""} detected`
              : "Scanning..."}
          </span>
        </div>
        {cameraActive && isModelLoaded && detectedFaces.length === 0 && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          >
            <Scan className="h-5 w-5 text-primary" />
          </motion.div>
        )}
        {detectedFaces.length > 0 && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-safe/20"
          >
            <div className="h-2.5 w-2.5 rounded-full bg-safe pulse-ring" />
          </motion.div>
        )}
      </div>

      {/* Scan line when no faces */}
      {cameraActive && isModelLoaded && detectedFaces.length === 0 && (
        <div className="scan-line absolute inset-x-0 h-24 z-10" />
      )}

      {/* Corner brackets */}
      <div className="absolute left-4 top-16 h-8 w-8 border-l-2 border-t-2 border-primary/40 rounded-tl-lg z-10" />
      <div className="absolute right-4 top-16 h-8 w-8 border-r-2 border-t-2 border-primary/40 rounded-tr-lg z-10" />
      <div className="absolute bottom-16 left-4 h-8 w-8 border-b-2 border-l-2 border-primary/40 rounded-bl-lg z-10" />
      <div className="absolute bottom-16 right-4 h-8 w-8 border-b-2 border-r-2 border-primary/40 rounded-br-lg z-10" />

      {/* Face detection boxes with person info */}
      {containerSize.width > 0 && detectedFaces.map((face, idx) => {
        const person = matchedPeople.get(idx) ?? null;
        // Mirror the x coordinate since video is mirrored
        const mirroredBox = {
          ...face,
          x: videoSize.width - face.x - face.width,
        };
        return (
          <FaceBoxCard
            key={idx}
            person={person}
            box={mirroredBox}
            videoWidth={videoSize.width}
            videoHeight={videoSize.height}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            isNew={!person}
          />
        );
      })}

      {/* Subtitle overlay */}
      {speechSupported && (
        <SubtitleOverlay
          transcript={transcript}
          interimTranscript={interimTranscript}
          isListening={isListening}
          onToggle={toggleSpeech}
        />
      )}
    </div>
  );
};

export default CameraOverlay;
