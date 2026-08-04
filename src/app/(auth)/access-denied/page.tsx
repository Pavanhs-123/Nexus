"use client";

import { BrainCircuit, ShieldAlert, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AccessDeniedPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await authClient.signOut();
    router.replace("/sign-in");
  }

  return (
    <main className="auth-page">
      <section className="auth-card" style={{ width: "min(100%, 460px)", textAlign: "center" }}>
        <div className="auth-brand" style={{ justifyContent: "center" }}>
          <span><BrainCircuit size={18} /></span>
          Nexus
        </div>
        
        <div style={{ display: "grid", placeItems: "center", margin: "24px 0" }}>
          <div style={{ 
            width: "60px", 
            height: "60px", 
            borderRadius: "50%", 
            background: "rgba(239, 68, 68, 0.1)", 
            color: "#ef4444", 
            display: "grid", 
            placeItems: "center" 
          }}>
            <ShieldAlert size={28} />
          </div>
        </div>

        <p className="eyebrow" style={{ color: "#ef4444" }}>ACCESS DENIED</p>
        <h1 style={{ fontSize: "22px", marginBottom: "12px" }}>Registration Request Declined</h1>
        
        <p className="auth-subtitle" style={{ marginBottom: "24px", lineHeight: "1.6" }}>
          Your registration request for this private Nexus instance was declined by the administrator. 
          Please contact the system administrator if you believe this is a mistake.
        </p>

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: "20px", display: "grid", gap: "10px" }}>
          <button 
            onClick={handleLogout}
            disabled={loading}
            className="auth-submit"
            style={{ 
              width: "100%", 
              background: "transparent", 
              border: "1px solid var(--border)", 
              color: "var(--ink)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer"
            }}
          >
            <LogOut size={16} />
            {loading ? "Signing out..." : "Return to Sign In"}
          </button>
        </div>
      </section>
    </main>
  );
}
