"use client";

import Link from "next/link";
import { Users, Stethoscope, Building2, Megaphone, ArrowRight, ShieldAlert, Activity, Gift } from "lucide-react";
import { PageHeader, Pill, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, StatCard, SmoothAreaChart, Legend, BarRow, ShareBar, Ring, TipsCard, Initials } from "@/components/dash";
import { useDemo, ROLE_LABEL } from "@/lib/demo-store";
import { allAccounts, doctorStatus } from "@/lib/accounts";
import data from "@/data/accounts.json";

const ROLE_TONE = { user: "primary", doctor: "sky", org: "amber", admin: "violet" } as const;

export default function AdminOverviewPage() {
  const { state } = useDemo();
  const accounts = allAccounts(state);
  const users = accounts.filter((a) => a.role === "user").length;
  const doctors = accounts.filter((a) => a.role === "doctor");
  const verified = doctors.filter((d) => doctorStatus(d.id, state) === "verified").length;
  const pending = doctors.filter((d) => doctorStatus(d.id, state) === "pending").length;
  const orgs = accounts.filter((a) => a.role === "org").length;
  const reports = data.stats.reportsByArea.reduce((s, r) => s + r.reports, 0);
  const signups = data.stats.signupsLast7Days;
  const signupTotal = signups.reduce((s, d) => s + d.users, 0);
  const peak = signups.reduce((a, b) => (b.users > a.users ? b : a));
  const areas = data.stats.reportsByArea;
  const maxArea = Math.max(...areas.map((a) => a.reports));

  return (
    <>
      <PageHeader eyebrow="Admin portal" title="Platform overview" subtitle="Everything across AirSense BD at a glance.">
        <Pill tone="outline">Sample figures</Pill>
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="General users" icon={Users} tone="primary" value={users} foot={`${data.stats.activePlans} on a breathing plan`} />
          <StatCard label="Doctors" icon={Stethoscope} tone="sky" value={doctors.length} foot={pending ? `${pending} awaiting verification` : "All checked"} footTone={pending ? "warn" : "good"} />
          <StatCard label="Organizations" icon={Building2} tone="amber" value={orgs} foot="City and clean-up teams" />
          <StatCard label="Reports this month" icon={Megaphone} tone="rose" value={reports} foot={`Most from ${areas[0].area}`} />
        </StaggerItem>

        {pending > 0 && (
          <StaggerItem className="col-span-full">
            <Link href="/admin/doctors" className="group flex items-center justify-between gap-3 rounded-[1.4rem] bg-amber-50 p-4 text-sm text-amber-900 shadow-card dark:bg-amber-950/60 dark:text-amber-100">
              <span className="flex items-center gap-2.5 font-medium">
                <span className="grid size-8 place-items-center rounded-full bg-amber-500/20"><ShieldAlert className="size-4" /></span>
                {pending} doctor{pending > 1 ? "s are" : " is"} waiting for BMDC verification
              </span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </StaggerItem>
        )}

        <StaggerItem className="lg:col-span-8">
          <Panel className="h-full">
            <PanelTitle sub="New accounts per day, last 7 days">Sign-ups</PanelTitle>
            <div className="mb-4">
              <Legend items={[{ label: "Sign-ups this week", color: "var(--primary)", value: signupTotal }]} />
            </div>
            <SmoothAreaChart data={signups} xKey="day" height={250} leftDomain={[0, "auto"]} series={[{ key: "users", label: "Sign-ups", color: "var(--primary)" }]} />
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-4">
          <Panel>
            <PanelTitle sub="All accounts, including deleted ones you can restore">Accounts by role</PanelTitle>
            <ShareBar
              parts={[
                { label: "Users", value: users, color: "var(--primary)" },
                { label: "Doctors", value: doctors.length, color: "#3b82f6" },
                { label: "Organizations", value: orgs, color: "#f59e0b" },
              ]}
            />
          </Panel>
          <Panel className="flex-1">
            <PanelTitle action={<Link href="/admin/doctors" className="text-xs font-medium text-primary">Review</Link>}>Doctor verification</PanelTitle>
            <div className="flex items-center gap-5">
              <Ring value={verified} max={Math.max(1, doctors.length)} size={104} stroke={9} color="#3b82f6">
                <div>
                  <div className="text-xl tracking-tight tabular-nums">{verified}/{doctors.length}</div>
                  <div className="text-[10px] text-muted-foreground">verified</div>
                </div>
              </Ring>
              <div className="flex flex-col gap-2 text-xs">
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#3b82f6]" /> Verified <b className="tabular-nums">{verified}</b></span>
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-amber-500" /> Pending <b className="tabular-nums">{pending}</b></span>
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-muted-foreground/40" /> Rejected <b className="tabular-nums">{doctors.length - verified - pending}</b></span>
              </div>
            </div>
          </Panel>
        </StaggerItem>

        <StaggerItem className="lg:col-span-4">
          <Panel className="h-full">
            <PanelTitle sub="Citizen reports this month">Reports by area</PanelTitle>
            <div className="flex flex-col gap-3.5">
              {areas.map((a, i) => (
                <BarRow key={a.area} label={a.area} value={a.reports} max={maxArea} color={i === 0 ? "#f43f5e" : "color-mix(in oklch, #f43f5e 45%, transparent)"} delay={i * 0.06} />
              ))}
            </div>
          </Panel>
        </StaggerItem>

        <StaggerItem className="lg:col-span-5">
          <Panel className="h-full">
            <PanelTitle action={<Link href="/admin/users" className="text-xs font-medium text-primary">Manage users</Link>}>Newest accounts</PanelTitle>
            <ul className="flex flex-col gap-1">
              {accounts.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-2xl px-2 py-2 text-sm transition-colors hover:bg-muted/60">
                  <span className="flex min-w-0 items-center gap-3">
                    <Initials name={a.name} tone={ROLE_TONE[a.role]} />
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate">{a.name}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{a.detail}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">{ROLE_LABEL[a.role]}</span>
                    <span className="hidden text-[10px] text-muted-foreground sm:inline">{a.joined}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-3">
          <StatCard label="Active breathing plans" icon={Activity} tone="leaf" value={data.stats.activePlans} foot="Set by doctors" />
          <StatCard label="Free follow-ups redeemed" icon={Gift} tone="violet" value={data.stats.pointsRedeemed + (state.booking?.usedPoints ? 1 : 0)} foot="Paid for with green points" />
        </StaggerItem>

        <StaggerItem className="col-span-full">
          <TipsCard
            tips={[
              <>Sign-ups peaked on <b>{peak.day}</b> with {peak.users} new accounts.</>,
              <><b>{areas[0].area}</b> sent the most citizen reports ({areas[0].reports}). Check that a clean-up team covers it.</>,
              pending ? <>{pending} doctor{pending > 1 ? "s are" : " is"} waiting for BMDC verification.</> : <>No doctors are waiting for verification.</>,
            ]}
          />
        </StaggerItem>
      </Stagger>
    </>
  );
}
