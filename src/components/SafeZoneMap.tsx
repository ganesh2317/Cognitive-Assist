import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Shield, AlertTriangle, Minus, Plus, Send, MessageSquare, Navigation, Settings2 } from "lucide-react";
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import GlassCard from "./GlassCard";
import StatusBadge from "./StatusBadge";
import { toast } from "sonner";

// Fix Leaflet default icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const patientIcon = new L.DivIcon({
  className: "",
  html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:hsl(199 89% 48% / 0.25);border:2px solid hsl(199 89% 48%);box-shadow:0 0 12px hsl(199 89% 48% / 0.4);">
    <div style="width:14px;height:14px;border-radius:50%;background:hsl(199 89% 48%);"></div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
});

const homeIcon = new L.DivIcon({
  className: "",
  html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:hsl(142 71% 45% / 0.25);border:2px solid hsl(142 71% 45%);">
    <div style="width:10px;height:10px;border-radius:50%;background:hsl(142 71% 45%);"></div>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

// Component to recenter map
function RecenterMap({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

const SafeZoneMap = () => {
  // default coordinates for AIT Chikkamagaluru campus (will be replaced by GPS when available)
  const [homeLocation, setHomeLocation] = useState<[number, number]>([13.3333, 75.7833]);
  const [patientLocation, setPatientLocation] = useState<[number, number]>([13.3333, 75.7833]);
  const [safeRadius, setSafeRadius] = useState(500); // meters
  const [isInZone, setIsInZone] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [alertMessage, setAlertMessage] = useState("Please come back to the safe area. Your caregiver has been notified.");
  const [locationLoaded, setLocationLoaded] = useState(false);
  const [simulatingExit, setSimulatingExit] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Get real GPS location and keep updating patient position
  useEffect(() => {
    if ("geolocation" in navigator) {
      const watcher = navigator.geolocation.watchPosition(
        (pos) => {
          const loc: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          // update patient location every time GPS reports a fix
          setPatientLocation(loc);
          if (!locationLoaded) {
            setHomeLocation(loc);
            setLocationLoaded(true);
          }
        },
        () => {
          // if we fail, still mark as loaded so map renders
          setLocationLoaded(true);
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
      );

      // fallback: after 10s without a fix, render with default AIT location
      const fallback = setTimeout(() => {
        if (!locationLoaded) setLocationLoaded(true);
      }, 10000);

      return () => {
        navigator.geolocation.clearWatch(watcher);
        clearTimeout(fallback);
      };
    } else {
      setLocationLoaded(true);
    }
  }, []);

  // Check if patient is inside zone
  const checkBoundary = useCallback((patientLoc: [number, number], homeLoc: [number, number], radius: number) => {
    const distance = getDistanceMeters(patientLoc, homeLoc);
    return distance <= radius;
  }, []);

  // Update zone status when locations change
  useEffect(() => {
    const inside = checkBoundary(patientLocation, homeLocation, safeRadius);
    const wasInZone = isInZone;
    setIsInZone(inside);

    if (wasInZone && !inside) {
      toast.error("⚠️ Patient has left the safe zone!", {
        description: "An alert has been triggered.",
        duration: 5000,
      });
    }
  }, [patientLocation, homeLocation, safeRadius, checkBoundary]);

  // Simulate patient moving outside
  const simulateExit = () => {
    if (simulatingExit) {
      // Return to home
      setPatientLocation(homeLocation);
      setSimulatingExit(false);
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    setSimulatingExit(true);
    let step = 0;
    const maxSteps = 20;
    const targetLat = homeLocation[0] + 0.008; // ~800m north
    const targetLng = homeLocation[1] + 0.005;

    intervalRef.current = setInterval(() => {
      step++;
      const progress = step / maxSteps;
      const lat = homeLocation[0] + (targetLat - homeLocation[0]) * progress;
      const lng = homeLocation[1] + (targetLng - homeLocation[1]) * progress;
      setPatientLocation([lat, lng]);

      if (step >= maxSteps) {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    }, 300);
  };

  const sendAlertMessage = () => {
    toast.success("📩 Alert message sent to patient!", {
      description: alertMessage.slice(0, 80) + "...",
      duration: 4000,
    });
    setShowMessageDialog(false);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const distanceFromHome = Math.round(getDistanceMeters(patientLocation, homeLocation));

  return (
    <div className="space-y-4">
      {/* Map */}
      <GlassCard className="relative overflow-hidden p-0">
        <div className="h-[45vh] w-full overflow-hidden rounded-2xl">
          {locationLoaded && (
            <MapContainer
              center={patientLocation}
              zoom={15}
              style={{ height: "100%", width: "100%", borderRadius: "1rem" }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              />
              {/* recenter map to the live patient coordinates */}
              <RecenterMap center={patientLocation} zoom={15} />

              {/* Safe zone circle */}
              <Circle
                center={homeLocation}
                radius={safeRadius}
                pathOptions={{
                  color: isInZone ? "hsl(142, 71%, 45%)" : "hsl(0, 72%, 60%)",
                  fillColor: isInZone ? "hsl(142, 71%, 45%)" : "hsl(0, 72%, 60%)",
                  fillOpacity: 0.08,
                  weight: 2,
                  dashArray: "8 6",
                }}
              />

              {/* Home marker */}
              <Marker position={homeLocation} icon={homeIcon}>
                <Popup>
                  <strong>Home (Safe Zone Center)</strong>
                  <br />
                  Radius: {safeRadius}m
                </Popup>
              </Marker>

              {/* Patient marker */}
              <Marker position={patientLocation} icon={patientIcon}>
                <Popup>
                  <strong>Patient Location</strong>
                  <br />
                  {distanceFromHome}m from home
                  <br />
                  Status: {isInZone ? "✅ Safe" : "⚠️ Outside Zone"}
                </Popup>
              </Marker>
            </MapContainer>
          )}
        </div>

        {/* Map overlay controls */}
        <div className="absolute left-3 top-3 z-[1000]">
          <div className="rounded-xl bg-foreground/60 px-3 py-1.5 text-[11px] font-medium text-primary-foreground backdrop-blur-md">
            <Navigation className="mr-1 inline h-3 w-3" />
            {distanceFromHome}m from home
          </div>
        </div>
      </GlassCard>

      {/* Safe Zone Radius Control */}
      <GlassCard>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-muted-foreground" />
            <p className="text-caption font-semibold text-muted-foreground">Safe Zone Radius</p>
          </div>
          <span className="text-headline text-primary font-bold">{safeRadius}m</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSafeRadius(Math.max(100, safeRadius - 100))}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground transition-colors hover:bg-secondary/80"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={100}
            max={2000}
            step={50}
            value={safeRadius}
            onChange={(e) => setSafeRadius(Number(e.target.value))}
            className="flex-1 accent-primary"
          />
          <button
            onClick={() => setSafeRadius(Math.min(2000, safeRadius + 100))}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground transition-colors hover:bg-secondary/80"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
          <span>100m</span>
          <span>1000m</span>
          <span>2000m</span>
        </div>
      </GlassCard>

      {/* Status & Actions */}
      <GlassCard>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className={`h-5 w-5 ${isInZone ? "text-safe" : "text-destructive"}`} />
            <div>
              <p className="text-body font-medium">Location Status</p>
              <StatusBadge status={isInZone ? "safe" : "alert"} label={isInZone ? "Inside Safe Zone" : "Outside Safe Zone!"} />
            </div>
          </div>
          <button
            onClick={simulateExit}
            className="glass-button text-caption"
          >
            {simulatingExit ? "Return Home" : "Simulate Exit"}
          </button>
        </div>
      </GlassCard>

      {/* Alert when outside */}
      <AnimatePresence>
        {!isInZone && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            <GlassCard className="border-destructive/30 bg-destructive/5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                <div className="flex-1">
                  <p className="text-body font-medium text-destructive">Patient has left the safe zone!</p>
                  <p className="mt-1 text-caption text-muted-foreground">
                    Currently {distanceFromHome}m from home. Caregiver has been notified.
                  </p>
                  <button
                    onClick={() => setShowMessageDialog(true)}
                    className="mt-3 flex items-center gap-2 rounded-xl bg-destructive px-4 py-2.5 text-caption font-semibold text-destructive-foreground transition-transform active:scale-95"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Alert Message
                  </button>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Dialog */}
      <AnimatePresence>
        {showMessageDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] flex items-end justify-center bg-foreground/40 backdrop-blur-sm px-4 pb-6"
            onClick={(e) => e.target === e.currentTarget && setShowMessageDialog(false)}
          >
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="w-full max-w-lg"
            >
              <GlassCard className="shadow-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  <h3 className="text-headline">Send Alert to Patient</h3>
                </div>
                <textarea
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-border bg-secondary/50 p-3 text-body text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder="Type your message..."
                />
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={sendAlertMessage}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-caption font-semibold text-primary-foreground transition-transform active:scale-95"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Message
                  </button>
                  <button
                    onClick={() => setShowMessageDialog(false)}
                    className="glass-button flex-1 text-center text-caption"
                  >
                    Cancel
                  </button>
                </div>
                <div className="mt-3 space-y-1.5">
                  <p className="text-[11px] font-medium text-muted-foreground">Quick Messages:</p>
                  {[
                    "Please come back home, it's not safe outside.",
                    "Your caregiver is coming to get you. Stay where you are.",
                    "Time to come home. Dinner is ready.",
                  ].map((msg) => (
                    <button
                      key={msg}
                      onClick={() => setAlertMessage(msg)}
                      className="block w-full rounded-lg bg-secondary/50 px-3 py-2 text-left text-[12px] text-foreground transition-colors hover:bg-secondary"
                    >
                      {msg}
                    </button>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

function getDistanceMeters(p1: [number, number], p2: [number, number]): number {
  const R = 6371000;
  const dLat = ((p2[0] - p1[0]) * Math.PI) / 180;
  const dLon = ((p2[1] - p1[1]) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1[0] * Math.PI) / 180) * Math.cos((p2[0] * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default SafeZoneMap;
