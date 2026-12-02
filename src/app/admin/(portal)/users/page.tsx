"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, Trash2, Ban, RotateCcw, Users, ChevronDown, AlertTriangle } from "lucide-react";
import { Card, PageHeader, Pill, Btn, Segmented, Notice, inputClass } from "@/components/kit";
import { useDemo, ROLE_LABEL, type Role } from "@/lib/demo-store";
import { allAccounts, doctorStatus } from "@/lib/accounts";

type Filter = "all" | Exclude<Role, "admin">;

export default function AdminUsersPage() {
  const { state, update } = useDemo();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const accounts = allAccounts(state).filter(
    (a) => (filter === "all" || a.role === filter) && `${a.name} ${a.contact} ${a.detail}`.toLowerCase().includes(query.toLowerCase()),
  );

  const toggleSuspend = (id: string) =>
    update((s) => ({
      ...s,
      admin: { ...s.admin, suspended: s.admin.suspended.includes(id) ? s.admin.suspended.filter((x) => x !== id) : [...s.admin.suspended, id] },
    }));
  const remove = (id: string) => {
    update((s) => ({ ...s, admin: { ...s.admin, deleted: [...s.admin.deleted, id] } }));
    setConfirm(null);
    setOpen(null);
  };

  return (
    <>
      <PageHeader eyebrow="Admin portal" title="Users & profiles" subtitle="View, suspend or delete any account. All accounts here are fictional.">
        {state.admin.deleted.length > 0 && (
          <Btn variant="outline" size="sm" onClick={() => update((s) => ({ ...s, admin: { ...s.admin, deleted: [] } }))}>
            <RotateCcw /> Restore {state.admin.deleted.length} deleted (demo)
          </Btn>
        )}
      </PageHeader>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Segmented
            label="Account type"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "user", label: "General users" },
              { value: "doctor", label: "Doctors" },
              { value: "org", label: "Organizations" },
            ]}
          />
          <div className="relative md:w-72">
            <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
            <input className={`${inputClass} pl-9`} placeholder="Search name, email or area" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border">
          <div className="hidden grid-cols-[2fr_1fr_1fr_auto] gap-4 bg-muted px-4 py-3 text-xs font-semibold text-muted-foreground uppercase md:grid">
            <span>Account</span><span>Type</span><span>Status</span><span className="w-8" />
          </div>
          {accounts.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-sm text-muted-foreground"><Users className="size-6" /> No accounts match.</div>
          )}
          <AnimatePresence initial={false}>
            {accounts.map((a) => {
              const ds = a.role === "doctor" ? doctorStatus(a.id, state) : null;
              return (
                <motion.div key={a.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="border-t first:border-t-0">
                  <button type="button" onClick={() => setOpen(open === a.id ? null : a.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 text-left text-sm hover:bg-muted/50 md:grid-cols-[2fr_1fr_1fr_auto]">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-primary">{a.name[0]}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{a.contact}</span>
                      </span>
                    </span>
                    <span className="hidden md:block"><Pill tone="primary">{ROLE_LABEL[a.role]}</Pill></span>
                    <span className="hidden gap-1.5 md:flex">
                      {a.status === "suspended" ? <Pill tone="danger">Suspended</Pill> : <Pill tone="leaf">Active</Pill>}
                      {ds === "pending" && <Pill tone="warn">Unverified</Pill>}
                    </span>
                    <ChevronDown className={`size-4 text-muted-foreground transition-transform ${open === a.id ? "rotate-180" : ""}`} />
                  </button>
                  <AnimatePresence>
                    {open === a.id && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="flex flex-col gap-3 bg-muted/40 px-4 py-4 text-sm">
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div><div className="text-xs text-muted-foreground">Type</div>{ROLE_LABEL[a.role]}</div>
                            <div><div className="text-xs text-muted-foreground">Details</div>{a.detail}</div>
                            <div><div className="text-xs text-muted-foreground">Joined</div>{a.joined}</div>
                          </div>
                          {confirm === a.id ? (
                            <Notice tone="danger" icon={AlertTriangle}>
                              <div className="flex flex-col gap-2">
                                Delete {a.name}&apos;s profile and all their data? This can&apos;t be undone in the real app.
                                <div className="flex gap-2">
                                  <Btn size="sm" variant="danger" onClick={() => remove(a.id)}>Yes, delete</Btn>
                                  <Btn size="sm" variant="ghost" onClick={() => setConfirm(null)}>Cancel</Btn>
                                </div>
                              </div>
                            </Notice>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <Btn size="sm" variant="outline" onClick={() => toggleSuspend(a.id)}>
                                {a.status === "suspended" ? <><RotateCcw /> Reactivate</> : <><Ban /> Suspend</>}
                              </Btn>
                              <Btn size="sm" variant="outline" className="text-red-600" onClick={() => setConfirm(a.id)}><Trash2 /> Delete profile</Btn>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <p className="text-xs text-muted-foreground">{accounts.length} account{accounts.length === 1 ? "" : "s"} shown. Actions only change this browser&apos;s demo data.</p>
      </Card>
    </>
  );
}
