"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { 
  BrainCircuit, 
  Search, 
  Users, 
  UserCheck, 
  ArrowLeft, 
  Trash2, 
  RefreshCw,
  Clock,
  Ban
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  approvalStatus: "PENDING" | "ACTIVE" | "REJECTED" | "SUSPENDED";
  createdAt: string;
  approvedAt: string | null;
  approvedBy: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  suspendedAt: string | null;
  reason: string | null;
}

export default function AdminPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  
  // Dashboard state variables
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search, filtering and sorting
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<string>("desc");
  
  // Action details
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | "suspend" | "reactivate" | "delete" | null>(null);
  const [reasonInput, setReasonInput] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch users list
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        status: selectedStatus === "ALL" ? "" : selectedStatus,
        sortBy,
        sortOrder,
      });

      const response = await fetch(`/api/admin/users?${params.toString()}`);
      if (!response.ok) {
        if (response.status === 403) {
          router.replace("/");
          return;
        }
        throw new Error("Failed to retrieve user listing from database.");
      }

      const data = await response.json();
      setUsers(data);
      setError(null);
    } catch (err: unknown) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred while fetching data.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [search, selectedStatus, sortBy, sortOrder, router]);

  // Auth Guard protection
  useEffect(() => {
    if (!sessionPending) {
      if (!session) {
        router.replace("/sign-in");
      } else {
        const user = session.user as unknown as { role: string; approvalStatus: string };
        if (user.role !== "ADMIN" || user.approvalStatus !== "ACTIVE") {
          router.replace("/");
        } else {
          const timer = setTimeout(() => {
            fetchUsers();
          }, 0);
          return () => clearTimeout(timer);
        }
      }
    }
  }, [session, sessionPending, fetchUsers, router]);

  // Handle User Action executions
  const handleActionSubmit = async () => {
    if (!actionUserId || !actionType) return;
    
    setActionLoading(true);
    try {
      if (actionType === "delete") {
        const response = await fetch(`/api/admin/users/${actionUserId}`, {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Failed to delete user account.");
      } else {
        const response = await fetch(`/api/admin/users/${actionUserId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: actionType,
            reason: reasonInput || undefined,
          }),
        });
        if (!response.ok) {
          const body = await response.json();
          throw new Error(body.error || "Failed to process user status update.");
        }
      }

      // Close modal overlays and reload listing
      setActionUserId(null);
      setActionType(null);
      setReasonInput("");
      fetchUsers();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Could not complete the action. Please try again.";
      alert(errorMessage);
    } finally {
      setActionLoading(false);
    }
  };

  if (sessionPending || loading && users.length === 0) {
    return (
      <main className="auth-page" style={{ display: "grid", placeItems: "center" }}>
        <section className="auth-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center" }}>
          <div style={{ color: "var(--accent)" }}>
            <BrainCircuit className="spin" size={32} />
          </div>
          <p style={{ color: "var(--muted)", margin: 0, fontSize: "14px" }}>Loading administrative dashboard...</p>
        </section>
      </main>
    );
  }

  // Calculate quick stats counters
  const totalCount = users.length;
  const pendingCount = users.filter(u => u.approvalStatus === "PENDING").length;
  const activeCount = users.filter(u => u.approvalStatus === "ACTIVE").length;
  const suspendedCount = users.filter(u => u.approvalStatus === "SUSPENDED").length;

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", color: "var(--ink)", padding: "40px 24px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        
        {/* Header toolbar */}
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px", gap: "16px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button 
              onClick={() => router.push("/")}
              style={{ 
                background: "transparent", 
                border: "1px solid var(--border)", 
                padding: "8px 12px", 
                borderRadius: "8px", 
                color: "var(--muted)", 
                cursor: "pointer", 
                display: "flex", 
                alignItems: "center", 
                gap: "8px",
                fontSize: "13px"
              }}
            >
              <ArrowLeft size={16} />
              Back to Workspace
            </button>
            <h1 style={{ fontSize: "24px", fontWeight: 750, letterSpacing: "-0.6px", margin: 0 }}>
              Admin Console
            </h1>
          </div>

          <button 
            onClick={fetchUsers}
            style={{ 
              background: "transparent", 
              border: "1px solid var(--border)", 
              padding: "8px 12px", 
              borderRadius: "8px", 
              color: "var(--ink)", 
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px"
            }}
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </header>

        {/* Dashboard quick stats row */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "32px" }}>
          
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ background: "rgba(79, 70, 229, 0.1)", color: "#4f46e5", padding: "10px", borderRadius: "10px" }}>
              <Users size={22} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", fontWeight: "500" }}>TOTAL REGISTERED</p>
              <h3 style={{ margin: "4px 0 0", fontSize: "22px", fontWeight: "bold" }}>{totalCount}</h3>
            </div>
          </div>

          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ background: "rgba(255, 149, 0, 0.1)", color: "#ff9500", padding: "10px", borderRadius: "10px" }}>
              <Clock size={22} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", fontWeight: "500" }}>PENDING APPROVAL</p>
              <h3 style={{ margin: "4px 0 0", fontSize: "22px", fontWeight: "bold" }}>{pendingCount}</h3>
            </div>
          </div>

          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ background: "rgba(16, 185, 129, 0.1)", color: "#10b981", padding: "10px", borderRadius: "10px" }}>
              <UserCheck size={22} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", fontWeight: "500" }}>ACTIVE USERS</p>
              <h3 style={{ margin: "4px 0 0", fontSize: "22px", fontWeight: "bold" }}>{activeCount}</h3>
            </div>
          </div>

          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "14px", padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{ background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", padding: "10px", borderRadius: "10px" }}>
              <Ban size={22} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", fontWeight: "500" }}>SUSPENDED</p>
              <h3 style={{ margin: "4px 0 0", fontSize: "22px", fontWeight: "bold" }}>{suspendedCount}</h3>
            </div>
          </div>

        </section>

        {/* Filters and Search Panel */}
        <section style={{ 
          background: "var(--surface)", 
          border: "1px solid var(--border)", 
          borderRadius: "14px", 
          padding: "16px", 
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap"
        }}>
          {/* Search Inputs */}
          <div style={{ position: "relative", width: "100%", maxWidth: "320px" }}>
            <Search style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} size={16} />
            <input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              style={{
                width: "100%",
                background: "var(--bg)",
                border: "1px solid var(--border)",
                padding: "8px 12px 8px 36px",
                borderRadius: "8px",
                color: "var(--ink)",
                fontSize: "13px"
              }}
            />
          </div>

          {/* Filtering tabs */}
          <div style={{ display: "flex", gap: "6px", background: "var(--bg)", padding: "4px", borderRadius: "8px", border: "1px solid var(--border)", flexWrap: "wrap" }}>
            {["ALL", "PENDING", "ACTIVE", "REJECTED", "SUSPENDED"].map(status => (
              <button
                key={status}
                onClick={() => setSelectedStatus(status)}
                style={{
                  background: selectedStatus === status ? "var(--surface)" : "transparent",
                  border: 0,
                  color: selectedStatus === status ? "var(--ink)" : "var(--muted)",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: selectedStatus === status ? "600" : "500",
                  cursor: "pointer",
                  boxShadow: selectedStatus === status ? "0 2px 8px rgba(0,0,0,0.05)" : "none"
                }}
              >
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Sorting */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
            <span style={{ color: "var(--muted)" }}>Sort by:</span>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                padding: "6px 10px",
                borderRadius: "6px",
                color: "var(--ink)",
                cursor: "pointer"
              }}
            >
              <option value="createdAt">Registration Date</option>
              <option value="name">Name</option>
            </select>

            <select 
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                padding: "6px 10px",
                borderRadius: "6px",
                color: "var(--ink)",
                cursor: "pointer"
              }}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </section>

        {/* User record listing cards */}
        {error && (
          <div style={{ background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.2)", padding: "16px", borderRadius: "12px", color: "#ef4444", marginBottom: "24px", fontSize: "14px" }}>
            {error}
          </div>
        )}

        {users.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "18px", color: "var(--muted)" }}>
            <Users size={32} style={{ marginBottom: "12px", opacity: 0.5 }} />
            <p style={{ margin: 0, fontSize: "14px" }}>No registration records found matching your filters.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "16px" }}>
            {users.map(user => {
              const initials = user.name ? user.name[0].toUpperCase() : "U";
              
              // Define dynamic badges
              let badgeBg = "rgba(255, 149, 0, 0.1)";
              let badgeColor = "#ff9500";
              let badgeText = "Pending";
              
              if (user.approvalStatus === "ACTIVE") {
                badgeBg = "rgba(16, 185, 129, 0.1)";
                badgeColor = "#10b981";
                badgeText = "Active";
              } else if (user.approvalStatus === "REJECTED") {
                badgeBg = "rgba(239, 68, 68, 0.1)";
                badgeColor = "#ef4444";
                badgeText = "Rejected";
              } else if (user.approvalStatus === "SUSPENDED") {
                badgeBg = "rgba(100, 116, 139, 0.1)";
                badgeColor = "#64748b";
                badgeText = "Suspended";
              }

              return (
                <article 
                  key={user.id} 
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "16px",
                    padding: "20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "24px",
                    flexWrap: "wrap",
                    transition: "border-color 0.15s ease"
                  }}
                >
                  {/* User Profile Info */}
                  <div style={{ display: "flex", alignItems: "center", gap: "16px", flex: 1, minWidth: "260px" }}>
                    <div style={{ 
                      width: "48px", 
                      height: "48px", 
                      borderRadius: "12px", 
                      background: "var(--bg)", 
                      display: "grid", 
                      placeItems: "center", 
                      fontWeight: "bold", 
                      fontSize: "18px",
                      color: "var(--accent)",
                      border: "1px solid var(--border)"
                    }}>
                      {initials}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "600" }}>{user.name}</h4>
                        <span style={{ 
                          background: badgeBg, 
                          color: badgeColor, 
                          fontSize: "11px", 
                          padding: "2px 8px", 
                          borderRadius: "20px",
                          fontWeight: "600",
                          letterSpacing: "0.2px"
                        }}>
                          {badgeText}
                        </span>
                        {user.role === "ADMIN" && (
                          <span style={{ background: "rgba(79, 70, 229, 0.1)", color: "#4f46e5", fontSize: "10px", padding: "2px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                            Admin
                          </span>
                        )}
                      </div>
                      <p style={{ margin: "2px 0 6px", fontSize: "13px", color: "var(--muted)" }}>{user.email}</p>
                      
                      {/* Audit Details */}
                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", fontSize: "11px", color: "var(--muted)" }}>
                        <span>Registered: {new Date(user.createdAt).toLocaleDateString()}</span>
                        {user.approvalStatus === "ACTIVE" && user.approvedAt && (
                          <span>Approved: {new Date(user.approvedAt).toLocaleDateString()}</span>
                        )}
                        {user.approvalStatus === "REJECTED" && user.rejectedAt && (
                          <span style={{ color: "#ef4444" }}>Declined: {new Date(user.rejectedAt).toLocaleDateString()}</span>
                        )}
                        {user.approvalStatus === "SUSPENDED" && user.suspendedAt && (
                          <span style={{ color: "#64748b" }}>Suspended: {new Date(user.suspendedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                      
                      {user.reason && (
                        <p style={{ margin: "6px 0 0", fontSize: "11px", padding: "4px 8px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "6px", color: "var(--muted)" }}>
                          <strong>Reason:</strong> {user.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    
                    {/* Approve Action */}
                    {user.approvalStatus === "PENDING" && (
                      <>
                        <button
                          onClick={() => { setActionUserId(user.id); setActionType("approve"); }}
                          style={{
                            background: "rgba(16, 185, 129, 0.1)",
                            color: "#10b981",
                            border: 0,
                            padding: "8px 14px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => { setActionUserId(user.id); setActionType("reject"); }}
                          style={{
                            background: "rgba(239, 68, 68, 0.08)",
                            color: "#ef4444",
                            border: 0,
                            padding: "8px 14px",
                            borderRadius: "8px",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {/* Suspend Action */}
                    {user.approvalStatus === "ACTIVE" && user.role !== "ADMIN" && (
                      <button
                        onClick={() => { setActionUserId(user.id); setActionType("suspend"); }}
                        style={{
                          background: "transparent",
                          border: "1px solid var(--border)",
                          color: "var(--muted)",
                          padding: "8px 14px",
                          borderRadius: "8px",
                          fontSize: "12px",
                          fontWeight: "500",
                          cursor: "pointer",
                        }}
                      >
                        Suspend
                      </button>
                    )}

                    {/* Reactivate Action */}
                    {(user.approvalStatus === "SUSPENDED" || user.approvalStatus === "REJECTED") && (
                      <button
                        onClick={() => { setActionUserId(user.id); setActionType("reactivate"); }}
                        style={{
                          background: "rgba(79, 70, 229, 0.1)",
                          color: "#4f46e5",
                          border: 0,
                          padding: "8px 14px",
                          borderRadius: "8px",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        Reactivate
                      </button>
                    )}

                    {/* Delete Action (prevent self deletion) */}
                    {session && user.id !== session.user.id && (
                      <button
                        onClick={() => { setActionUserId(user.id); setActionType("delete"); }}
                        aria-label="Delete User"
                        style={{
                          background: "transparent",
                          border: "1px solid rgba(239, 68, 68, 0.2)",
                          color: "#ef4444",
                          width: "34px",
                          height: "34px",
                          borderRadius: "8px",
                          display: "grid",
                          placeItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}

                  </div>

                </article>
              );
            })}
          </div>
        )}

      </div>

      {/* Confirmation Overlays / Action Modals */}
      {actionUserId && actionType && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0, 0, 0, 0.6)",
          display: "grid",
          placeItems: "center",
          zIndex: 100,
          padding: "20px"
        }}>
          <section className="auth-card" style={{ width: "min(100%, 420px)", boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }}>
            <h2 style={{ fontSize: "18px", margin: "0 0 12px", textTransform: "capitalize", fontWeight: "bold" }}>
              {actionType} User Record
            </h2>
            <p style={{ fontSize: "13px", color: "var(--muted)", margin: "0 0 16px", lineHeight: "1.6" }}>
              Are you sure you want to {actionType} this user? 
              {actionType === "reject" || actionType === "suspend" 
                ? " You can optionally enter a reason below, which will be visible on their status screen." 
                : " This user's database session state will update immediately."}
            </p>

            {/* Optional Reason Inputs */}
            {(actionType === "reject" || actionType === "suspend") && (
              <textarea 
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Reason (optional)..."
                rows={3}
                style={{
                  width: "100%",
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  color: "var(--ink)",
                  padding: "8px 12px",
                  fontSize: "13px",
                  marginBottom: "16px",
                  fontFamily: "inherit",
                  resize: "none"
                }}
              />
            )}

            {/* Modal Controls */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                disabled={actionLoading}
                onClick={() => { setActionUserId(null); setActionType(null); setReasonInput(""); }}
                style={{
                  background: "transparent",
                  border: "1px solid var(--border)",
                  color: "var(--ink)",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={handleActionSubmit}
                style={{
                  background: actionType === "delete" || actionType === "reject" || actionType === "suspend" ? "#ef4444" : "#4f46e5",
                  color: "white",
                  border: 0,
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                {actionLoading ? "Processing..." : "Confirm"}
              </button>
            </div>
          </section>
        </div>
      )}

    </div>
  );
}
