import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Shield, AlertTriangle } from "lucide-react";
import GlassCard from "./GlassCard";
import StatusBadge from "./StatusBadge";

const SafeZoneMap = () => {
  const [isInZone, setIsInZone] = useState(true);

  return (
    <div className="space-y-4">
      {/* Map visualization */}
      <GlassCard className="relative overflow-hidden">
        <div className="relative h-64 rounded-xl bg-gradient-to-br from-secondary to-muted">
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `
                linear-gradient(hsl(var(--border)) 1px, transparent 1px),
                linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)
              `,
              backgroundSize: '30px 30px'
            }}
          />
          
          {/* Safe zone circle */}
          <motion.div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-safe/40 bg-safe/5"
            style={{ width: 180, height: 180 }}
            animate={{ scale: [1, 1.02, 1] }}
            transition={{ repeat: Infinity, duration: 3 }}
          />

          {/* Home marker */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-safe/20">
              <div className="h-3 w-3 rounded-full bg-safe" />
            </div>
          </div>

          {/* Patient marker */}
          <motion.div
            className="absolute"
            animate={isInZone
              ? { left: "52%", top: "45%" }
              : { left: "78%", top: "25%" }
            }
            transition={{ type: "spring", stiffness: 100, damping: 20 }}
          >
            <div className="flex flex-col items-center">
              <div className="pulse-ring flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <span className="mt-1 rounded-full bg-foreground/70 px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                Patient
              </span>
            </div>
          </motion.div>

          {/* Labels */}
          <div className="absolute bottom-3 left-3 rounded-lg bg-foreground/50 px-2 py-1 text-[10px] text-primary-foreground backdrop-blur">
            Safe Zone: 500m radius
          </div>
        </div>
      </GlassCard>

      {/* Status */}
      <GlassCard>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-safe" />
            <div>
              <p className="text-body font-medium">Location Status</p>
              <StatusBadge status={isInZone ? "safe" : "alert"} label={isInZone ? "Inside Safe Zone" : "Outside Safe Zone!"} />
            </div>
          </div>
          <button
            onClick={() => setIsInZone(!isInZone)}
            className="glass-button text-caption"
          >
            {isInZone ? "Simulate Exit" : "Return to Zone"}
          </button>
        </div>
      </GlassCard>

      {/* Alert */}
      {!isInZone && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <GlassCard className="border-destructive/30 bg-destructive/5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
              <div>
                <p className="text-body font-medium text-destructive">Alert: Patient has left the safe zone</p>
                <p className="mt-1 text-caption text-muted-foreground">Notification sent to caregiver. Last known position updated.</p>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </div>
  );
};

export default SafeZoneMap;
