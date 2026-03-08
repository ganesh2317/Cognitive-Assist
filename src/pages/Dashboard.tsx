import { motion } from "framer-motion";
import { Camera, Clock, MapPin, Shield, Brain, Activity, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import GlassCard from "@/components/GlassCard";
import StatusBadge from "@/components/StatusBadge";
import PageHeader from "@/components/PageHeader";
import BottomNav from "@/components/BottomNav";

const quickActions = [
  { icon: Camera, label: "Camera", path: "/camera-memory", color: "text-primary", bg: "bg-primary/10" },
  { icon: Clock, label: "Memories", path: "/memory-timeline", color: "text-accent", bg: "bg-accent/10" },
  { icon: MapPin, label: "Location", path: "/map-tracking", color: "text-safe", bg: "bg-safe/10" },
  { icon: Shield, label: "Caregiver", path: "/caregiver-dashboard", color: "text-info", bg: "bg-info/10" },
];

const recentPeople = [
  { name: "Ganesh", relationship: "Son", time: "2h ago" },
  { name: "Sarah", relationship: "Daughter", time: "Yesterday" },
  { name: "Dr. Patel", relationship: "Doctor", time: "2 days ago" },
];

const Dashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header area */}
      <div className="px-5 pt-12">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2 flex items-center justify-between"
        >
          <div>
            <p className="text-caption text-muted-foreground">Good Morning</p>
            <h1 className="text-display gradient-text">Guardian</h1>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
            <Brain className="h-6 w-6 text-primary" />
          </div>
        </motion.div>

        {/* Status card */}
        <GlassCard className="mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-safe" />
              <div>
                <p className="text-body font-medium">System Status</p>
                <p className="text-caption text-muted-foreground">All monitors active</p>
              </div>
            </div>
            <StatusBadge status="safe" label="Active" />
          </div>
        </GlassCard>

        {/* Quick Actions */}
        <div className="mt-6">
          <p className="mb-3 text-caption font-semibold text-muted-foreground">Quick Actions</p>
          <div className="grid grid-cols-4 gap-3">
            {quickActions.map((action, i) => (
              <motion.button
                key={action.label}
                onClick={() => navigate(action.path)}
                className="glass-card flex flex-col items-center gap-2 p-4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                whileTap={{ scale: 0.95 }}
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.bg}`}>
                  <action.icon className={`h-5 w-5 ${action.color}`} />
                </div>
                <span className="text-[11px] font-medium text-foreground">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Recent People */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-caption font-semibold text-muted-foreground">Recent People</p>
            <button onClick={() => navigate("/camera-memory")} className="text-caption text-primary">
              View All
            </button>
          </div>
          <div className="space-y-2">
            {recentPeople.map((person, i) => (
              <motion.div
                key={person.name}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
              >
                <GlassCard variant="hover" className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-body font-medium">{person.name}</p>
                    <p className="text-[12px] text-muted-foreground">{person.relationship}</p>
                  </div>
                  <p className="text-[12px] text-muted-foreground">{person.time}</p>
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Location Summary */}
        <div className="mt-6">
          <GlassCard>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-safe/10">
                <MapPin className="h-5 w-5 text-safe" />
              </div>
              <div className="flex-1">
                <p className="text-body font-medium">Location</p>
                <p className="text-caption text-muted-foreground">Inside safe zone • Home</p>
              </div>
              <StatusBadge status="safe" label="Safe" />
            </div>
          </GlassCard>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default Dashboard;
