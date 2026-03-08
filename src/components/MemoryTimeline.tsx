import { motion } from "framer-motion";
import { MessageSquare, MapPin, Pill, Heart, Calendar } from "lucide-react";
import GlassCard from "./GlassCard";

const memories = [
  {
    date: "Today",
    items: [
      { icon: MessageSquare, text: "Talked with Ganesh about the garden", time: "2:30 PM", color: "text-primary" },
      { icon: Pill, text: "Took morning medicines on time", time: "9:00 AM", color: "text-safe" },
    ],
  },
  {
    date: "Yesterday",
    items: [
      { icon: MapPin, text: "Visited the park with Sarah", time: "4:00 PM", color: "text-accent" },
      { icon: Heart, text: "Grandson called on video", time: "11:30 AM", color: "text-destructive" },
      { icon: MessageSquare, text: "Doctor appointment discussion", time: "10:00 AM", color: "text-info" },
    ],
  },
  {
    date: "2 Days Ago",
    items: [
      { icon: Calendar, text: "Weekly check-up with Dr. Patel", time: "3:00 PM", color: "text-primary" },
      { icon: MessageSquare, text: "Neighbour Mrs. Kumar visited", time: "11:00 AM", color: "text-accent" },
    ],
  },
];

const MemoryTimeline = () => (
  <div className="space-y-6">
    {memories.map((group, gi) => (
      <div key={group.date}>
        <motion.p
          className="mb-3 text-caption font-semibold text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: gi * 0.1 }}
        >
          {group.date}
        </motion.p>
        <div className="relative ml-3 space-y-3 border-l-2 border-border pl-5">
          {group.items.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: gi * 0.1 + i * 0.08 }}
            >
              <GlassCard className="relative">
                {/* Timeline dot */}
                <div className="absolute -left-[29px] top-5 h-3 w-3 rounded-full border-2 border-background bg-primary" />
                <div className="flex items-start gap-3">
                  <item.icon className={`mt-0.5 h-4 w-4 shrink-0 ${item.color}`} />
                  <div className="flex-1">
                    <p className="text-body">{item.text}</p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">{item.time}</p>
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

export default MemoryTimeline;
