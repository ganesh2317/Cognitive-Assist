import { motion } from "framer-motion";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}

const PageHeader = ({ title, subtitle, icon }: PageHeaderProps) => (
  <motion.div
    className="mb-6 flex items-center gap-3"
    initial={{ opacity: 0, x: -12 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4 }}
  >
    {icon && (
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>
    )}
    <div>
      <h1 className="text-title">{title}</h1>
      {subtitle && <p className="text-caption text-muted-foreground">{subtitle}</p>}
    </div>
  </motion.div>
);

export default PageHeader;
