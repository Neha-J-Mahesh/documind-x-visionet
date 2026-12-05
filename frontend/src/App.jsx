import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload,
  FileText,
  ShieldAlert,
  TrendingUp,
  Copy,
  Check,
  Download,
  LayoutList,
  ChevronRight,
  Play,
  Activity,
  Sparkles,
  Fingerprint,
  Banknote,
  Clock,
  Mic,
  LogOut,
  User,
  Shield,
  Bot,
  Eye,
  EyeOff,
  Mail,
  Lock,
  UserCheck,
  Building2,
  Badge,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8001";
const TOKEN_KEY = "documind_x_token";

const STEP_LABELS = [
  "Multi-Modal Vision Ingestion",
  "LangGraph RAG Policy Retrieval",
  "XAI Risk & Leakage Scoring",
];

const riskConfig = {
  HIGH: { border: "border-red-500", bg: "bg-red-500/5", text: "text-red-400", pill: "bg-red-500/10 text-red-400 border-red-500/30" },
  MEDIUM: { border: "border-amber-500", bg: "bg-amber-500/5", text: "text-amber-400", pill: "bg-amber-500/10 text-amber-400 border-amber-500/30" },
  LOW: { border: "border-emerald-500", bg: "bg-emerald-500/5", text: "text-emerald-400", pill: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
};

const formatInr = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n || 0);

const ROLES = [
  "Compliance Officer",
  "Procurement & Billing Auditor",
  "Legal Counsel",
  "Risk Auditor",
];

function apiHeaders(token) {
  return {
    "Authorization": `Bearer ${token}`,
  };
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) || null);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const [showRegPassword, setShowRegPassword] = useState(true);

  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [prevUrl, setPrevUrl] = useState(null);
  const [mode, setMode] = useState("contract");
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState("idle");
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [copied, setCopied] = useState({});
  const [tab, setTab] = useState("exec");
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    if (token && !user) {
      fetch(`${API_BASE}/auth/me`, { headers: apiHeaders(token) })
        .then((r) => {
          if (r.ok) return r.json();
          throw new Error("invalid token");
        })
        .then((data) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        });
    }
    return () => {
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [token]);

  const signIn = useCallback(async (identifier, password) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Invalid credentials");
      }
      const data = await res.json();
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthMode("login");
    } catch (e) {
      setAuthError(e.message || "Sign in failed");
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const register = useCallback(async (form) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Registration failed");
      }
      const data = await res.json();
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthMode("login");
    } catch (e) {
      setAuthError(e.message || "Registration failed");
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setAnalysis(null);
    setFile(null);
    setFileUrl(null);
    setStatus("idle");
    setError(null);
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setPrevUrl(null);
    setFileUrl(null);
  }, [prevUrl, fileUrl]);

  const fillSample = useCallback(() => {
    document.querySelectorAll('input[name="identifier"]').forEach((el) => (el.value = "compliance@karnatakafinserve.in"));
    document.querySelectorAll('input[name="password"]').forEach((el) => (el.value = "BankAudit@2026"));
  }, []);

  const loadDemo = useCallback(async (name) => {
    if (!token) return;
    setStatus("idle");
    setAnalysis(null);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/samples/${name}`, { headers: apiHeaders(token) });
      if (!res.ok) throw new Error("sample not found");
      const blob = await res.blob();
      const f = new File([blob], name, { type: "application/pdf" });
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      setPrevUrl(fileUrl);
      setFileUrl(URL.createObjectURL(blob));
      setFile(f);
    } catch (e) {
      setError("Failed to load demo sample: " + e.message);
    }
  }, [token, prevUrl, fileUrl]);

  const handleFile = useCallback((e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are supported");
      return;
    }
    setStatus("idle");
    setAnalysis(null);
    setError(null);
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    setPrevUrl(fileUrl);
    setFileUrl(URL.createObjectURL(f));
    setFile(f);
  }, [prevUrl, fileUrl]);

  const runAnalysis = useCallback(async () => {
    if (!file) return;
    setStatus("running");
    setAnalysis(null);
    setError(null);
    setActiveStep(1);
    const t1 = setTimeout(() => setActiveStep(2), 600);
    const t2 = setTimeout(() => setActiveStep(3), 1200);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      fd.append("user_role", user ? user.role : "Compliance Officer");
      fd.append("user_name", user ? user.full_name : "Neha J M");
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        body: fd,
        headers: apiHeaders(token),
      });
      if (!res.ok) {
        let detail = `Server error ${res.status}`;
        try {
          const errData = await res.json();
          detail = errData.detail || errData.message || detail;
        } catch (_) {
          // ignore body parse errors
        }
        throw new Error(detail);
      }
      const data = await res.json();
      setAnalysis(data);
    } catch (e) {
      setError(e.message || "Analysis failed");
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setStatus("done");
      setActiveStep(0);
    }
  }, [file, mode, token, user]);

  const copyRedline = useCallback(async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied((prev) => ({ ...prev, [id]: true }));
      setTimeout(() => setCopied((prev) => ({ ...prev, [id]: false })), 1600);
    } catch (e) {
      setCopied((prev) => ({ ...prev, [id]: false }));
    }
  }, []);

  const exportJson = useCallback(() => {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `documind-x-audit-${mode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [analysis, mode]);

  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch(`${API_BASE}/audit-logs`, { headers: apiHeaders(token) });
      if (!res.ok) throw new Error("failed to fetch audit logs");
      setAuditLogs(await res.json());
    } catch (e) {
      setError("Failed to load audit trail: " + e.message);
    } finally {
      setAuditLoading(false);
    }
  }, [token]);

  const findings = analysis ? analysis.findings : [];
  const detections = analysis ? analysis.visual_detections : [];
  const filtered = filter === "ALL" ? findings : findings.filter((f) => f.risk_level === filter);
  const highCount = findings.filter((f) => f.risk_level === "HIGH").length;

  const segmentCls = (active) =>
    `px-3 py-1.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
      active ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
    }`;

  // ---------- Auth Portal ----------
  if (!token) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 md:p-0 bg-slate-950">
        <div className="w-full max-w-5xl glass-panel rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
          {/* Left brand panel */}
          <div className="md:w-1/2 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-10 md:p-12 border-r border-slate-800 flex flex-col justify-between min-h-[600px]">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-brand-600/20 text-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/25">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-2xl tracking-tight">DocuMind-X</div>
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Enterprise Portal</div>
                </div>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-4 leading-tight">
                Bank-Grade Multi-Modal Contract &amp; Invoice Intelligence
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed mb-8">
                Secure BFSI document auditing with role-based access control, JWT authentication, and per-tenant bank isolation. All audit trails are persisted to your bank's governance log.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3 text-xs text-slate-300">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-400" />
                  <div>ISO 27001 / RBI Data Localization Ready</div>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-300">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-400" />
                  <div>Zero External Retention — Zero-Trust VPC</div>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-300">
                  <UserCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-400" />
                  <div>Role-Based Access Control per Bank Officer</div>
                </div>
              </div>
            </div>
            <div className="pt-8">
              <div className="flex gap-2 mb-6">
                {["HDFC Bank", "ICICI Bank", "Karnataka FinServe", "Axis Bank", "Kotak Mahindra"].map((b, i) => (
                  <span key={i} className="px-2 py-1 rounded bg-slate-800/50 border border-slate-700 text-[10px] text-slate-400">{b}</span>
                ))}
              </div>
              <div className="text-[10px] text-slate-500">DocuMind-X Enterprise &middot; Secure Audit Workspace</div>
            </div>
          </div>

          {/* Right auth card */}
          <div className="md:w-1/2 p-8 md:p-12 bg-slate-900/80 border-t md:border-t-0 border-l border-slate-800/50 flex flex-col relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-5 h-5 text-brand-400" />
              <span className="text-sm font-bold text-slate-100">
                {authMode === "login" ? "Bank Officer Sign In" : "Register Bank Officer"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-8">{authMode === "login" ? "Access your bank's document audit workspace." : "Create a new bank officer account."}</p>

            {authMode === "login" ? (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const identifier = fd.get("identifier");
                    const password = fd.get("password");
                    if (identifier && password) signIn(identifier, password);
                  }}
                  noValidate
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                      Corporate Email or Employee ID
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                      <input
                        name="identifier"
                        type="text"
                        className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                        placeholder="compliance@bank.in or KFB-CMP-104"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-[10px] text-slate-400 hover:text-slate-200 p-1"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                      <input
                        name="password"
                        type={showPassword ? "text" : "password"}
                        className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="remember"
                      type="checkbox"
                      className="rounded bg-slate-950 border-slate-600 text-brand-600 focus:ring-brand-500"
                    />
                    <label htmlFor="remember" className="text-xs text-slate-400">
                      Remember session
                    </label>
                  </div>
                  {authError && (
                    <div className="rounded-lg bg-red-500/5 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {authLoading ? (
                      <Activity className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Sign In to Bank Workspace
                  </button>
                </form>

                <div className="mt-6 pt-6 border-t border-slate-800/50">
                  <button
                    onClick={fillSample}
                    className="w-full py-2.5 rounded-lg text-xs text-brand-400 hover:text-brand-300 hover:bg-brand-500/5 transition flex items-center justify-center gap-1 underline-offset-4"
                  >
                    <UserCheck className="w-3 h-3" />
                    Fill Sample Bank Credentials (compliance@karnatakafinserve.in / BankAudit@2026)
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  const form = {
                    full_name: fd.get("full_name"),
                    bank_name: fd.get("bank_name"),
                    employee_id: fd.get("employee_id"),
                    email: fd.get("email"),
                    role: fd.get("role"),
                    password: fd.get("password"),
                  };
                  if (
                    form.full_name &&
                    form.bank_name &&
                    form.employee_id &&
                    form.email &&
                    form.role &&
                    form.password
                  ) {
                    register(form);
                  }
                }}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      name="full_name"
                      type="text"
                      className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                      placeholder="Neha J M"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                    Bank / Institution Name
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      name="bank_name"
                      type="text"
                      className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                      placeholder="Karnataka FinServe Bank Ltd."
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                    Employee ID
                  </label>
                  <div className="relative">
                    <Badge className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      name="employee_id"
                      type="text"
                      className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                      placeholder="KFB-CMP-104"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                    Corporate Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      name="email"
                      type="email"
                      className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                      placeholder="compliance@karnatakafinserve.in"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                    Role
                  </label>
                  <select
                    name="role"
                    className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition cursor-pointer"
                    required
                  >
                    <option value="Chief Compliance Officer">Chief Compliance Officer</option>
                    <option value="Procurement & Billing Auditor">Procurement & Billing Auditor</option>
                    <option value="Enterprise Legal Reviewer">Enterprise Legal Reviewer</option>
                    <option value="Risk Auditor">Risk Auditor</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="text-[10px] text-slate-400 hover:text-slate-200 p-1"
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      name="password"
                      type={showRegPassword ? "text" : "password"}
                      className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none transition"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>
                {authError && (
                  <div className="rounded-lg bg-red-500/5 border border-red-500/30 p-3 text-xs text-red-300 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <Activity className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  Create Bank Officer Account
                </button>
              </form>
            )}

            <div className="mt-8 text-center">
              {authMode === "login" ? (
                <>
                  <p className="text-xs text-slate-500">New bank officer? </p>
                  <button
                    onClick={() => {
                      setAuthMode("register");
                      setAuthError(null);
                    }}
                    className="text-xs font-medium text-brand-400 hover:text-brand-300 underline"
                  >
                    Register Bank Officer
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-500">Already have an account? </p>
                  <button
                    onClick={() => {
                      setAuthMode("login");
                      setAuthError(null);
                    }}
                    className="text-xs font-medium text-brand-400 hover:text-brand-300 underline"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Main Workspace ----------
  return (
    <div className="min-h-screen p-4 md:p-8">
      {error && (
        <div className="mb-6 glass-panel p-4 border border-red-500/30 bg-red-500/5 flex items-center gap-3">
          <Mic className="w-5 h-5 text-red-400" />
          <div className="text-sm text-red-300">{error}</div>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-xs text-slate-400 hover:text-white underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <header className="glass-panel mb-6 sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-600/20 text-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/25">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xl tracking-tight">DocuMind-X</div>
                <div className="text-xs text-slate-400">Enterprise BFSI Multi-Modal Document & Legacy Contract Auditor</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Bank</span>
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-brand-600/10 border border-brand-500/30 text-brand-300">
                  {user?.bank_name}
                </span>
              </div>
              <div className="hidden md:flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Officer</span>
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  {user?.employee_id}
                </span>
              </div>
              <div className="hidden md:flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Role</span>
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-800 border border-slate-700 text-slate-200">
                  {user?.role}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Audit Mode</span>
                  <div className="flex bg-slate-800/60 border border-slate-700 rounded-xl p-1">
                    <button
                      onClick={() => { setMode("contract"); setAnalysis(null); }}
                      className={segmentCls(mode === "contract")}
                    >
                      Contract Risk Audit
                    </button>
                    <button
                      onClick={() => { setMode("invoice"); setAnalysis(null); }}
                      className={segmentCls(mode === "invoice")}
                    >
                      Invoice Reconciliation
                    </button>
                  </div>
                </div>

                <select
                  defaultValue=""
                  className="hidden md:block bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-brand-500 outline-none cursor-pointer"
                  onChange={(e) => (e.target.value ? loadDemo(e.target.value) : null)}
                >
                  <option value="">Load Demo Sample</option>
                  <option value="sample_bfsi_contract.pdf">BFSI Contract</option>
                  <option value="sample_vendor_invoice.pdf">Vendor Invoice</option>
                </select>
                <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-brand-400 hover:bg-slate-800/80 transition cursor-pointer">
                  <Upload className="w-4 h-4" /> Upload PDF
                  <input type="file" accept=".pdf" className="hidden" onChange={handleFile} />
                </label>
                <button
                  onClick={fetchAuditLogs}
                  className="flex items-center gap-2 bg-slate-800 border border-slate-600 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-white transition"
                >
                  <Bot className="w-4 h-4" /> Audit Trail
                </button>
                <button
                  onClick={signOut}
                  className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2 text-sm text-red-400 hover:bg-red-500/20 transition"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {!file && (
        <div className="glass-panel flex flex-col items-center justify-center py-24 text-center">
          <ShieldAlert className="w-16 h-16 text-slate-600 mb-6" />
          <h3 className="text-lg font-bold mb-2">No document loaded</h3>
          <p className="text-slate-400 max-w-sm mb-8">
            Upload a BFSI contract or vendor invoice PDF, or load a demo sample to begin the multi-modal audit.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => loadDemo("sample_bfsi_contract.pdf")}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-sm text-slate-200 hover:bg-slate-700 transition"
            >
              <FileText className="w-4 h-4" /> Load Contract Demo
            </button>
            <button
              onClick={() => loadDemo("sample_vendor_invoice.pdf")}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 border border-slate-600 rounded-xl text-sm text-slate-200 hover:bg-slate-700 transition"
            >
              <Banknote className="w-4 h-4" /> Load Invoice Demo
            </button>
            <label className="flex items-center gap-2 px-5 py-2.5 bg-brand-600/10 border border-brand-500/30 rounded-xl text-sm text-brand-400 hover:bg-brand-600/20 transition cursor-pointer">
              <Upload className="w-4 h-4" /> Upload PDF
              <input type="file" accept=".pdf" className="hidden" onChange={handleFile} />
            </label>
          </div>
        </div>
      )}

      {file && (
        <>
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Agent Pipeline</span>
              <span className="text-xs font-medium">
                {status === "running" ? "Auditing document..." : status === "done" ? "Analysis complete" : "Idle"}
              </span>
            </div>
            <div className="flex gap-2">
              {STEP_LABELS.map((label, i) => {
                const done = status === "done";
                const active = status === "running" && activeStep === i + 1;
                return (
                  <div key={i} className="flex flex-col items-center gap-1.5 relative group">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      done
                        ? "bg-brand-600 text-white"
                        : active
                          ? "bg-brand-600 text-white shadow-[0_0_15px_rgba(56,189,248,0.6)]"
                          : "bg-slate-800 border border-slate-700 text-slate-400"
                    }`}>
                      {done ? (
                        <Check className="w-4 h-4" />
                      ) : active ? (
                        <Play className="w-3.5 h-3.5" />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span className={`text-xs ${done || active ? "text-slate-200" : "text-slate-500"} font-medium`}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <div className="glass-panel mb-4">
                <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-brand-400" />
                    <span className="font-medium text-sm">{file.name}</span>
                  </div>
                  <span className="text-xs bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                    {((file.size || 0) / 1024).toFixed(1)} KB
                  </span>
                </div>
                <div className="h-[520px] lg:h-[720px] overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 relative">
                  <iframe src={fileUrl} className="w-full h-full block" title="PDF preview" />
                  {status === "running" && (
                    <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center z-10 pointer-events-none">
                      <Activity className="w-10 h-10 text-brand-400 animate-spin" />
                      <p className="mt-2 text-xs text-slate-300">Ingesting pages at 150 DPI...</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={runAnalysis}
                  disabled={status === "running"}
                  className="flex-1 bg-brand-600 hover:bg-brand-500 text-white px-5 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === "running" ? <Activity className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Run Multi-Modal Audit
                </button>
                <button
                  onClick={() => {
                    setFile(null);
                    setFileUrl(null);
                    setAnalysis(null);
                    setStatus("idle");
                    setError(null);
                  }}
                  className="px-5 py-3 rounded-xl text-sm font-medium text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 transition"
                >
                  Remove
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="glass-panel p-5">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <h2 className="font-bold text-lg">Executive Report</h2>
                    <p className="text-xs text-slate-400">
                      Mode: {mode === "contract" ? "Contract Risk Audit" : "Invoice Reconciliation"}
                    </p>
                  </div>
                  <button
                    onClick={exportJson}
                    disabled={!analysis}
                    className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-sm text-slate-200 hover:bg-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" /> Export JSON Report
                  </button>
                </div>
              </div>

              <div className="glass-panel p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="kpi-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Total Findings</div>
                        <div className="text-2xl font-bold text-slate-100">{findings.length}</div>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-slate-500">
                        <LayoutList className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">High-Risk Clauses</div>
                        <div className="text-2xl font-bold text-red-400">{highCount}</div>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400">
                        <ShieldAlert className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Visual Stamps / Notes</div>
                        <div className="text-2xl font-bold text-brand-400">{detections.length}</div>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-400">
                        <Fingerprint className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Billing Leakage Saved (₹)</div>
                        <div className="text-2xl font-bold text-emerald-400">{formatInr(analysis ? analysis.leakage_amount_inr : 0)}</div>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                        <TrendingUp className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Fingerprint className="w-5 h-5 text-brand-400" />
                  <span className="font-semibold text-sm">Vision Detections — Stamps, Signatures &amp; Handwritten Notes</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {detections.map((d, i) => (
                    <span key={i} className="pill border-slate-600 bg-slate-800/60 text-slate-300">{d}</span>
                  ))}
                  {detections.length === 0 && (
                    <span className="text-xs text-slate-500">No stamps, signatures, or handwritten notes detected.</span>
                  )}
                </div>
              </div>

              <div className="flex gap-4 border-b border-slate-700/50 pb-2 mb-2">
                <button
                  onClick={() => setTab("exec")}
                  className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
                    tab === "exec" ? "border-brand-500 text-brand-400" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Executive Report
                </button>
                <button
                  onClick={() => setTab("findings")}
                  className={`px-3 py-2 text-sm font-medium border-b-2 transition ${
                    tab === "findings" ? "border-brand-500 text-brand-400" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Clause &amp; Line-Item Findings
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {tab === "exec" ? (
                  <>
                    <div className="mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-500" />
                      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Risk Filter</span>
                    </div>
                    <div className="flex gap-2 mb-4">
                      {["ALL", "HIGH", "MEDIUM", "LOW"].map((f) => (
                        <button
                          key={f}
                          onClick={() => setFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                            filter === f
                              ? "bg-slate-800 border-slate-500 text-slate-100"
                              : "bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2">
                      {filtered.length === 0 ? (
                        <div className="text-center py-6 text-slate-500 text-sm">No findings match the selected filter.</div>
                      ) : (
                        filtered.map((f) => {
                          const cfg = riskConfig[f.risk_level] || riskConfig.LOW;
                          const id = `${f.page}-${f.clause_or_item}`;
                          return (
                            <div key={id} className={`risk-card ${cfg.border} ${cfg.bg}`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="pill border-transparent bg-slate-800 text-[10px] font-bold uppercase tracking-tighter">
                                  Page {f.page} Citation
                                </span>
                                <span className={`pill text-[10px] font-bold ${cfg.pill}`}>{f.risk_level}</span>
                              </div>
                              <div className="mb-2">
                                <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Clause / Line Item</div>
                                <div className="text-sm text-slate-200 italic mb-1">“{f.clause_or_item}”</div>
                                <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Explainable AI Reasoning</div>
                                <div className="text-sm text-slate-300 leading-relaxed">{f.issue}</div>
                              </div>
                              <div className="pt-3 border-t border-slate-700/40">
                                <div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Suggested Redline / Remediation</div>
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-300 leading-relaxed">
                                    {f.suggested_redline}
                                  </div>
                                  <button
                                    onClick={() => copyRedline(id, `REDLINE (Page ${f.page}) — ${f.clause_or_item}\n${f.suggested_redline}`)}
                                    className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-400 hover:bg-brand-600 hover:text-white transition"
                                    title="Copy redline"
                                  >
                                    {copied[id] ? (
                                      <Check className="w-4 h-4 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                ) : (
                  <div className="glass-panel p-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-700/50 text-slate-400 text-xs uppercase tracking-wider">
                            <th className="pb-3 font-medium w-16">Page</th>
                            <th className="pb-3 font-medium">Clause / Line Item</th>
                            <th className="pb-3 font-medium w-32">Risk</th>
                            <th className="pb-3 font-medium w-40">Suggested Redline</th>
                          </tr>
                        </thead>
                        <tbody>
                          {findings.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-slate-500">
                                No findings available. Run an audit first.
                              </td>
                            </tr>
                          ) : (
                            findings.map((f) => {
                              const cfg = riskConfig[f.risk_level] || riskConfig.LOW;
                              return (
                                <tr key={`${f.page}-${f.clause_or_item}`} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition">
                                  <td className="py-3 text-slate-300 font-mono">{f.page}</td>
                                  <td className="py-3 text-slate-200 max-w-[200px] truncate" title={f.clause_or_item}>
                                    {f.clause_or_item}
                                  </td>
                                  <td className="py-3">
                                    <span className={`pill text-[10px] font-bold ${cfg.pill}`}>{f.risk_level}</span>
                                  </td>
                                  <td className="py-3 text-slate-300 max-w-[260px] truncate" title={f.suggested_redline}>
                                    {f.suggested_redline}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Audit Trail Drawer */}
      {auditDrawerOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setAuditDrawerOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-none" />
          <div
            className="absolute right-0 top-0 h-full w-full md:w-[520px] bg-slate-900 border-l border-slate-700 shadow-2xl flex flex-col z-50"
            onClick={(e) => e.stopPropagation()}
          >
          <div className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-400" />
              <span className="font-semibold text-sm">Audit Trail — {user?.bank_name}</span>
            </div>
            <button
              onClick={() => setAuditDrawerOpen(false)}
              className="rounded p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
            </button>
          </div>
          <div className="px-6 py-3 border-b border-slate-700/50 bg-slate-900/50">
            <div className="flex gap-2 mb-1">
              <span className="pill bg-slate-800 text-[10px] text-slate-400 border-slate-700">{user?.employee_id}</span>
              <span className="pill bg-slate-800 text-[10px] text-slate-400 border-slate-700">{user?.role}</span>
            </div>
            <div className="text-[10px] text-slate-500">Authenticated officer audit history</div>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Governance Log</span>
              {auditLoading && <Activity className="w-4 h-4 text-brand-400 animate-spin" />}
            </div>
            {auditLogs.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">No audit trail records.</div>
            ) : (
              <div className="space-y-3">
                {auditLogs.map((log) => (
                  <div key={log.id} className="glass-panel p-3 border border-slate-700/40">
                    <div className="flex justify-between mb-1">
                      <span className="text-xs font-bold text-slate-200">{log.user_name}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{log.timestamp}</span>
                    </div>
                    <div className="flex gap-1 mb-2">
                      <span className="pill bg-slate-800 text-[9px] text-slate-400 border-slate-700">{log.employee_id || "—"}</span>
                      <span className="pill bg-slate-800 text-[9px] text-slate-400 border-slate-700">{log.bank_name || "—"}</span>
                      <span className="pill bg-slate-800 text-[9px] text-slate-400 border-slate-700">{log.mode}</span>
                    </div>
                    <div className="text-xs text-slate-400 mb-1 truncate">{log.file_name}</div>
                    <div className="grid grid-cols-3 gap-2 text-xs mb-2">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase">Findings</div>
                        <div className="text-slate-200 font-mono">{log.findings_count}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-red-500 uppercase">High Risk</div>
                        <div className="text-red-400 font-mono">{log.high_risk_count}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-emerald-500 uppercase">Leakage</div>
                        <div className="text-emerald-400 font-mono">{formatInr(log.leakage_inr)}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 uppercase font-semibold mb-1">LangGraph Trace</div>
                    <div className="text-xs text-slate-400 space-y-0.5 max-h-[100px] overflow-hidden">
                      {log.langgraph_trace.map((t, i) => (
                        <div key={i} className="truncate">{t}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="px-6 py-3 border-t border-slate-700/50">
            <button
              onClick={() => setAuditDrawerOpen(false)}
              className="w-full py-2 rounded-lg bg-slate-800 border border-slate-600 text-sm text-slate-300 hover:bg-slate-700 transition"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
