import { motion, AnimatePresence } from "framer-motion";
import { Camera, Scan, UserPlus } from "lucide-react";
import { useState, useEffect } from "react";
import PersonCard from "./PersonCard";

const mockPeople = [
  {
    name: "Ganesh",
    relationship: "Your Son",
    lastConversation: "You talked about visiting the doctor tomorrow.",
    recentMemory: "You had lunch together yesterday.",
    lastSeen: "2 hours ago",
  },
  {
    name: "Sarah",
    relationship: "Your Daughter",
    lastConversation: "She reminded you to take your evening medicine.",
    recentMemory: "She brought flowers last Sunday.",
    lastSeen: "Yesterday",
  },
];

const CameraOverlay = () => {
  const [scanning, setScanning] = useState(true);
  const [detected, setDetected] = useState<typeof mockPeople[0] | null>(null);
  const [showNewPerson, setShowNewPerson] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => {
      setScanning(false);
      setDetected(mockPeople[0]);
    }, 3000);

    const timer2 = setTimeout(() => {
      setDetected(mockPeople[1]);
    }, 8000);

    const timer3 = setTimeout(() => {
      setDetected(null);
      setShowNewPerson(true);
    }, 13000);

    const timer4 = setTimeout(() => {
      setShowNewPerson(false);
      setScanning(true);
      setDetected(null);
    }, 18000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, []);

  return (
    <div className="relative flex h-full flex-col">
      {/* Camera simulation background */}
      <div className="absolute inset-0 overflow-hidden rounded-2xl bg-gradient-to-br from-foreground/90 to-foreground/70">
        {/* Scan line */}
        {scanning && (
          <div className="scan-line absolute inset-x-0 h-24" />
        )}

        {/* Face detection box */}
        <AnimatePresence>
          {detected && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute left-1/2 top-1/4 -translate-x-1/2"
            >
              <div className="h-32 w-28 rounded-2xl border-2 border-primary/60">
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary/90 px-3 py-1 text-[12px] font-medium text-primary-foreground">
                  {detected.name}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Corner brackets */}
        <div className="absolute left-4 top-4 h-8 w-8 border-l-2 border-t-2 border-primary/40 rounded-tl-lg" />
        <div className="absolute right-4 top-4 h-8 w-8 border-r-2 border-t-2 border-primary/40 rounded-tr-lg" />
        <div className="absolute bottom-4 left-4 h-8 w-8 border-b-2 border-l-2 border-primary/40 rounded-bl-lg" />
        <div className="absolute bottom-4 right-4 h-8 w-8 border-b-2 border-r-2 border-primary/40 rounded-br-lg" />
      </div>

      {/* Status bar */}
      <div className="relative z-10 flex items-center justify-between p-4">
        <div className="flex items-center gap-2 rounded-full bg-foreground/30 px-3 py-1.5 backdrop-blur-md">
          <Camera className="h-3.5 w-3.5 text-primary-foreground" />
          <span className="text-[12px] font-medium text-primary-foreground">
            {scanning ? "Scanning..." : detected ? "Person Detected" : "Waiting..."}
          </span>
        </div>
        {scanning && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          >
            <Scan className="h-5 w-5 text-primary" />
          </motion.div>
        )}
      </div>

      {/* Bottom overlay card */}
      <div className="relative z-10 mt-auto p-4">
        <AnimatePresence mode="wait">
          {detected && (
            <motion.div
              key={detected.name}
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <PersonCard {...detected} />
            </motion.div>
          )}

          {showNewPerson && (
            <motion.div
              key="new"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="glass-card"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/15 text-warning">
                  <UserPlus className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-headline text-primary-foreground/90">New Person Detected</h3>
                  <p className="text-caption text-primary-foreground/60">Tap to add name and relationship</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="glass-button flex-1 text-center text-caption">Add Person</button>
                <button className="glass-button flex-1 text-center text-caption text-muted-foreground">Dismiss</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CameraOverlay;
