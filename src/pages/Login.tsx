import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Brain, Eye, EyeOff } from "lucide-react";
import GlassCard from "@/components/GlassCard";

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    navigate("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <motion.div
        className="w-full max-w-sm"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center">
          <motion.div
            className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 3 }}
          >
            <Brain className="h-8 w-8 text-primary" />
          </motion.div>
          <h1 className="text-title gradient-text">AI Dementia Guardian</h1>
          <p className="mt-1 text-caption text-muted-foreground">Protecting memories, ensuring safety</p>
        </div>

        <GlassCard>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-caption font-medium text-foreground">Email</label>
              <input
                type="email"
                defaultValue="caregiver@example.com"
                className="w-full rounded-xl border border-border bg-secondary/50 px-4 py-3 text-body outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-foreground">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  defaultValue="password123"
                  className="w-full rounded-xl border border-border bg-secondary/50 px-4 py-3 pr-12 text-body outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-primary py-3 text-body font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
            >
              Sign In
            </button>
          </form>
        </GlassCard>

        <p className="mt-4 text-center text-[12px] text-muted-foreground">
          Secure access for authorized caregivers only
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
