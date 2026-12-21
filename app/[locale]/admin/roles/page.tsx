"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyRound,
  Plus,
  Trash2,
  Lock,
  Loader2,
  Check,
  AlertTriangle,
  Sparkles,
  RefreshCw,
} from "lucide-react";

interface PermissionDef {
  key: string;
  label: string;
  labelAr: string;
  group: string;
  groupAr: string;
  description: string;
}

interface RoleItem {
  id: string;
  key: string;
  label: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  isLocked: boolean;
  userCount: number;
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [catalog, setCatalog] = useState<PermissionDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create role modal
  const [showCreate, setShowCreate] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/roles", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load roles");
      }
      setRoles(data.roles || []);
      setCatalog(data.permissionCatalog || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load roles");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const groupedCatalog = useMemo(() => {
    const map = new Map<string, PermissionDef[]>();
    for (const def of catalog) {
      const arr = map.get(def.group) || [];
      arr.push(def);
      map.set(def.group, arr);
    }
    return Array.from(map.entries());
  }, [catalog]);

  const handleTogglePermission = async (role: RoleItem, permKey: string) => {
    if (role.isLocked || role.key === "ceo") return;
    setFeedback(null);
    const hasIt = role.permissions.includes(permKey);
    const nextPermissions = hasIt
      ? role.permissions.filter((p) => p !== permKey)
      : [...role.permissions, permKey];

    // Optimistic update
    setRoles((prev) =>
      prev.map((r) =>
        r.key === role.key ? { ...r, permissions: nextPermissions } : r
      )
    );
    setSavingKey(`${role.key}:${permKey}`);

    try {
      const res = await fetch("/api/admin/roles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: role.key, permissions: nextPermissions }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to update permission");
      }
      window.dispatchEvent(new Event("tgn-admin-access-updated"));
      setFeedback({
        type: "success",
        text: `Updated '${role.label}' — ${hasIt ? "removed" : "granted"} ${permKey} (logged to Audit Logs).`,
      });
    } catch (err: any) {
      // Revert on error
      setRoles((prev) =>
        prev.map((r) =>
          r.key === role.key ? { ...r, permissions: role.permissions } : r
        )
      );
      setFeedback({
        type: "error",
        text: err?.message || "Could not save change",
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: newKey,
          label: newLabel,
          description: newDesc,
          permissions: [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to create role");
      }
      setShowCreate(false);
      setNewKey("");
      setNewLabel("");
      setNewDesc("");
      setFeedback({
        type: "success",
        text: `Created custom role '${json.role.label}'. Toggle its permissions in the matrix below.`,
      });
      await loadRoles();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to create role",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRole = async (role: RoleItem) => {
    if (role.isSystem || role.isLocked) return;
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/roles?key=${encodeURIComponent(role.key)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Failed to delete role");
      }
      setFeedback({
        type: "success",
        text: `Deleted custom role '${role.label}'.`,
      });
      await loadRoles();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to delete role",
      });
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border bg-white p-12 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-hot-pink" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 space-y-2">
        <p className="font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Access Restricted
        </p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dynamic RBAC</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Roles &amp; Permissions Matrix
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Toggle tab and action permissions for any role live — changes apply
            immediately and are recorded in Audit Logs.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            type="button"
            onClick={loadRoles}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 bg-white hover:bg-neutral-50 px-3.5 py-2.5 text-xs font-bold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black text-[#FFFF32] hover:bg-neutral-800 px-4 py-2.5 text-xs font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            New Custom Role
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Matrix Table */}
      <div className="rounded-2xl border border-black/10 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#F6EDDD]/60 border-b border-black/10">
                <th className="px-4 py-3.5 font-extrabold text-foreground min-w-[240px]">
                  Permission / Tab Action
                </th>
                {roles.map((role) => (
                  <th
                    key={role.key}
                    className="px-4 py-3.5 text-center min-w-[130px] border-l border-black/5"
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-extrabold text-foreground flex items-center gap-1">
                        {role.isLocked && (
                          <Lock className="w-3 h-3 text-amber-700" />
                        )}
                        {role.label}
                      </span>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        {role.userCount} user(s)
                      </span>
                      {!role.isSystem && !role.isLocked && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRole(role)}
                          className="text-[10px] text-red-600 hover:underline inline-flex items-center gap-0.5 mt-0.5"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {groupedCatalog.map(([groupName, perms]) => (
                <React.Fragment key={groupName}>
                  <tr className="bg-neutral-50">
                    <td
                      colSpan={roles.length + 1}
                      className="px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider text-neutral-600"
                    >
                      {groupName}
                    </td>
                  </tr>
                  {perms.map((perm) => (
                    <tr key={perm.key} className="hover:bg-neutral-50/60">
                      <td className="px-4 py-3">
                        <p className="font-bold text-foreground">
                          {perm.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {perm.description}
                        </p>
                        <code className="text-[10px] text-purple-700">
                          {perm.key}
                        </code>
                      </td>
                      {roles.map((role) => {
                        const checked =
                          role.isLocked || role.permissions.includes(perm.key);
                        const isSaving =
                          savingKey === `${role.key}:${perm.key}`;
                        return (
                          <td
                            key={`${role.key}-${perm.key}`}
                            className="px-4 py-3 text-center border-l border-black/5"
                          >
                            <button
                              type="button"
                              disabled={role.isLocked || isSaving}
                              onClick={() =>
                                handleTogglePermission(role, perm.key)
                              }
                              aria-label={`Toggle ${perm.label} for ${role.label}`}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition ${
                                checked
                                  ? role.isLocked
                                    ? "bg-neutral-200 border-neutral-300 text-neutral-600 cursor-not-allowed"
                                    : "bg-black border-black text-[#FFFF32] hover:bg-neutral-800"
                                  : "bg-white border-black/20 text-transparent hover:border-black/50"
                              }`}
                            >
                              {isSaving ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-current" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Custom Role Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-black/10 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-purple-700" />
              <h2 className="text-lg font-extrabold">Create Custom Role</h2>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold">Role Label</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finance Manager"
                  value={newLabel}
                  onChange={(e) => {
                    setNewLabel(e.target.value);
                    if (!newKey) {
                      setNewKey(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "_")
                          .replace(/^_+|_+$/g, "")
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">Role Key (slug)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. finance_manager"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">Description</label>
                <textarea
                  rows={2}
                  placeholder="What is this role responsible for?"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-xl border border-black/15 px-3 py-2 text-sm resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-bold hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-black text-[#FFFF32] px-4 py-2 text-xs font-bold hover:bg-neutral-800 disabled:opacity-50"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
