import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, ArrowLeft, Loader2, CheckCircle2, VideoOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useFaceDetection } from "@/hooks/useFaceDetection";
import { addPerson } from "@/lib/personStore";
import PageHeader from "@/components/PageHeader";

const AddPerson = () => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [step, setStep] = useState<"scan" | "form" | "success">("scan");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [capturedDescriptor, setCapturedDescriptor] = useState<Float32Array | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const { detectedFaces, isModelLoaded, loadingStatus, startDetection, stopDetection } = useFaceDetection();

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
      }
    } catch (err: any) {
      setCameraError(err.message || "Camera access denied");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
    }
    stopDetection();
    setCameraActive(false);
  }, [stopDetection]);

  useEffect(() => {
    if (step === "scan") {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [step, startCamera, stopCamera]);

  useEffect(() => {
    if (cameraActive && isModelLoaded && videoRef.current) {
      startDetection(videoRef.current);
    }
  }, [cameraActive, isModelLoaded, startDetection]);

  // Capture face when a single face is clearly detected
  useEffect(() => {
    if (step === "scan" && isModelLoaded && detectedFaces.length === 1) {
      const face = detectedFaces[0];
      if (face.descriptor && videoRef.current) {
        // Capture thumbnail
        try {
          const canvas = document.createElement("canvas");
          const size = 150;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const video = videoRef.current;
            const minDim = Math.min(video.videoWidth, video.videoHeight);
            const startX = (video.videoWidth - minDim) / 2;
            const startY = (video.videoHeight - minDim) / 2;
            
            // Draw a simulated mirror flip like the video element
            ctx.translate(size, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, startX, startY, minDim, minDim, 0, 0, size, size);
            
            setCapturedImage(canvas.toDataURL("image/jpeg", 0.6));
          }
        } catch (e) {
          console.error("Failed to capture thumbnail", e);
        }

        setCapturedDescriptor(face.descriptor);
        setStep("form");
      }
    }
  }, [detectedFaces, isModelLoaded, step]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capturedDescriptor || !name.trim()) return;

    // Convert Float32Array to standard array for localStorage
    const descriptorArray = Array.from(capturedDescriptor);

    addPerson({
      name: name.trim(),
      relationship: relationship.trim(),
      email: email.trim(),
      description: description.trim(),
      recentMemories: [],
      conversations: [],
      lastInteraction: new Date().toISOString(),
      profileImage: capturedImage || undefined,
      faceDescriptor: descriptorArray
    });

    setStep("success");
    setTimeout(() => {
      navigate("/dashboard");
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background pb-24 transition-colors duration-300">
      <div className="px-5 pt-12">
        <button 
          onClick={() => navigate("/dashboard")}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        
        <PageHeader 
          title="Add Person" 
          subtitle="Register a new face memory" 
          icon={<Camera className="h-5 w-5" />} 
        />

        <AnimatePresence mode="wait">
          {step === "scan" && (
            <motion.div
              key="scan"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mt-6"
            >
              <div className="relative h-96 w-full overflow-hidden rounded-[2rem] border border-border bg-foreground/5 shadow-2xl">
                <video
                  ref={videoRef}
                  className="absolute inset-0 h-full w-full object-cover"
                  playsInline
                  muted
                  style={{ transform: "scaleX(-1)" }}
                />
                
                {/* Overlays */}
                {!isModelLoaded && (
                   <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm gap-3">
                     <Loader2 className="h-8 w-8 animate-spin text-primary" />
                     <p className="font-medium text-foreground">{loadingStatus}</p>
                   </div>
                )}
                
                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 backdrop-blur-sm gap-3 p-6 text-center">
                     <VideoOff className="h-10 w-10 text-destructive" />
                     <p className="font-medium text-destructive">{cameraError}</p>
                     <button onClick={startCamera} className="glass-button text-sm mt-4">Try Again</button>
                  </div>
                )}

                {isModelLoaded && cameraActive && detectedFaces.length === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <div className="scan-line absolute inset-x-0 h-24 z-10" />
                    <div className="border-2 border-primary/50 w-48 h-48 rounded-[2.5rem] relative">
                       <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs font-semibold text-white drop-shadow-md">
                         Position face here
                       </span>
                    </div>
                  </div>
                )}

                {isModelLoaded && cameraActive && detectedFaces.length > 1 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-destructive/20 backdrop-blur-[2px]">
                    <p className="text-white font-bold bg-destructive/80 px-4 py-2 rounded-full">Too many faces detected!</p>
                  </div>
                )}
              </div>
              <p className="mt-6 text-center text-sm font-medium text-muted-foreground max-w-[280px] mx-auto">
                Please ask the person to look directly into the camera. We'll automatically capture their face.
              </p>
            </motion.div>
          )}

          {step === "form" && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 glass-panel p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-full bg-safe/20 flex items-center justify-center text-safe">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">Face Captured</h2>
                  <p className="text-xs text-muted-foreground">Now, add their details.</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground uppercase tracking-wide">Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    placeholder="e.g. Ganesh"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground uppercase tracking-wide">Relationship</label>
                  <input 
                    type="text" 
                    value={relationship}
                    onChange={e => setRelationship(e.target.value)}
                    required
                    className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    placeholder="e.g. Son"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground uppercase tracking-wide">Caregiver Email</label>
                  <input 
                    type="email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    placeholder="e.g. ganesh@example.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-muted-foreground uppercase tracking-wide">Description / Role</label>
                  <textarea 
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                    placeholder="e.g. Visits every weekend to help with groceries."
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-primary text-white rounded-xl py-4 font-semibold shadow-lg hover:shadow-xl hover:bg-primary/90 transition-all active:scale-[0.98]"
                >
                  Save Person
                </button>
              </form>
            </motion.div>
          )}

          {step === "success" && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-12 flex flex-col items-center justify-center text-center p-8"
            >
              <div className="glass-orb h-24 w-24 bg-safe/10 border-safe/20 text-safe mb-6">
                <CheckCircle2 className="h-12 w-12" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Saved Successfully</h2>
              <p className="text-muted-foreground font-medium">Their face is now securely stored in your memory.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AddPerson;
