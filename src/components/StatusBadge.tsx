import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "safe" | "warning" | "alert";
  label: string;
}

const StatusBadge = ({ status, label }: StatusBadgeProps) => {
  const styles = {
    safe: "bg-safe/15 text-safe",
    warning: "bg-warning/15 text-warning",
    alert: "bg-destructive/15 text-destructive",
  };

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-medium", styles[status])}>
      <span className={cn("h-1.5 w-1.5 rounded-full", {
        "bg-safe": status === "safe",
        "bg-warning": status === "warning",
        "bg-destructive": status === "alert",
      })} />
      {label}
    </span>
  );
};

export default StatusBadge;
