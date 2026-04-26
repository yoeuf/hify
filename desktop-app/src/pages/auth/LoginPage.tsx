import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/auth";
import { api } from "../../lib/api";
import { T } from "../../lib/tokens";
import LoginGlobe from "../../components/ui/LoginGlobe";
import { Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@hify/ui";
import { PlaneButton } from "../../components/ui/CollectionButtons";
import { useToast } from "../../components/ui/toast-tsx";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // For desktop app, we use a default admin username (e.g., 'manager')
      const { token } = await api.login({ username: "manager", password });
      
      // We must set the token in the store first so that the 'api.me()' call 
      // (which uses getToken() from the store) includes the Authorization header.
      useAuthStore.getState().setToken(token);
      
      const user = await api.me() as any;
      
      login(token, {
        id: user.id || null,
        username: user.username,
        department_id: user.department_id,
        role: user.username === "admin" ? "admin" : "manager",
        is_active: user.is_active ?? true,
        created_at: user.created_at || null,
      });
      
      toast.success("Welcome back!", { description: `Logged in as ${user.username}` });
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Login failed:", err);
      setError("Invalid password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 flex z-50 overflow-hidden bg-[#f4f1ec]">
      {/* Left side: Globe & Branding */}
      <div className="relative hidden lg:flex flex-col flex-1 bg-[#1c1a18] p-10 overflow-hidden justify-start">
        <div className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 pointer-events-none select-none opacity-80">
          <LoginGlobe size={720} />
        </div>
        <div className="relative z-10 flex flex-col gap-1 mt-4">
          <span className="font-heading text-6xl font-bold tracking-[8px] text-white/90 drop-shadow-sm">HIFY</span>
          <span className="text-xl text-white/40 tracking-widest font-medium mt-3 uppercase">Admin Desktop</span>
        </div>
        
        <div className="mt-auto relative z-10">
            <div className="h-px w-24 bg-white/20 mb-6" />
            <p className="text-white/30 text-sm max-w-xs leading-relaxed">
                Secure access to the Hify administrative panel. 
                Manage departments, personnel, and budgets with precision.
            </p>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="flex-1 flex items-center justify-center p-12">
        <Card className="w-full max-w-[480px] border-none shadow-none bg-transparent overflow-visible">
          <form onSubmit={handleSubmit} className="overflow-visible">
            <CardHeader className="space-y-6 flex flex-col items-center mb-10">
              <div className="h-16 w-full flex items-center justify-center">
                <img src="/air-algerie-logo.svg" alt="Air Algérie" className="h-16 w-auto object-contain" />
              </div>
              <div className="text-center w-full">
                <CardTitle className="text-4xl font-bold tracking-tight text-[#1c1a18]">Admin Access</CardTitle>
                <CardDescription className="mt-3 text-lg text-[#1c1a18]/50">
                  Enter the administrator password to continue
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-8 overflow-visible">
              {error && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-600 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-600" />
                  {error}
                </div>
              )}
              <div className="space-y-4">
                <div className="flex justify-between items-end px-1">
                    <label htmlFor="password" className="text-xs font-bold uppercase tracking-widest text-[#1c1a18]/40">Password</label>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
                  required
                  autoFocus
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-16 bg-white border-[#1c1a18]/5 rounded-xl px-6 text-xl transition-all focus:ring-2 focus:ring-[#E4241C]/10 focus:border-[#E4241C]/30"
                />
              </div>
            </CardContent>
            <CardFooter className="mt-8 overflow-visible">
              <PlaneButton 
                type="submit" 
                variant="ghost"
                size="sm"
                label={loading ? "Authenticating…" : "Unlock Dashboard"}
                disabled={loading}
                style={{ width: '100%', height: 42, borderRadius: 10, fontSize: 14, fontWeight: 700 }}
                accent={T.primary}
              />
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
