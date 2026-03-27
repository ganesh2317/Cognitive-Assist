import { motion } from "framer-motion";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}

const PageHeader = ({ title, subtitle, icon }: PageHeaderProps) => (
  <motion.div
    className="mb-6 flex items-center justify-between glass-panel px-6 py-4"
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, type: "spring" }}
  >
    <div>
      <h1 className="text-2xl font-semibold tracking-tight gradient-text">{title}</h1>
      {subtitle && <p className="text-sm font-medium text-muted-foreground/80 mt-1">{subtitle}</p>}
    </div>
    {icon && (
      <div className="glass-orb flex h-14 w-14 shrink-0 items-center justify-center text-primary shadow-lg animate-orb-float">
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent" />
        <div className="relative z-10">{icon}</div>
      </div>
    )}
  </motion.div>
);

export default PageHeader;
