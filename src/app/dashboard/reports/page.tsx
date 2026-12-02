"use client";

import { Megaphone, Plus, MapPin, Users, BadgeCheck, Inbox } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, BtnLink, Stagger, StaggerItem } from "@/components/kit";
import { ReportTimeline, SitePhotoMock } from "@/components/reports";
import { useDemo } from "@/lib/demo-store";
import reports from "@/data/reports.json";

export default function ReportsPage() {
  const { state } = useDemo();
  return (
    <>
      <PageHeader title="My reports" subtitle="Report dust, burning or smoke so the right team can clean it up, and follow what happens next.">
        <BtnLink href="/dashboard/report/new"><Plus /> New report</BtnLink>
      </PageHeader>

      <Stagger className="grid gap-5 lg:grid-cols-2">
        {state.myReports.map((r) => (
          <StaggerItem key={r.id}>
            <Card className="h-full">
              <CardTitle icon={Inbox} action={<Pill tone="primary">Just submitted</Pill>}>{r.category}</CardTitle>
              <div className="mb-4 flex flex-col gap-1 text-sm text-muted-foreground">
                <span className="font-mono text-foreground">{r.id}</span>
                <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {r.location}</span>
              </div>
              <ReportTimeline step={0} events={[{ label: "Submitted", date: r.submitted }]} />
            </Card>
          </StaggerItem>
        ))}

        {reports.reports.map((r) => (
          <StaggerItem key={r.id} className={r.resolved ? "lg:col-span-2" : ""}>
            <Card className="h-full">
              <CardTitle
                icon={r.resolved ? BadgeCheck : Megaphone}
                action={r.resolved ? <Pill tone="leaf">Resolved</Pill> : <Pill tone="primary">In progress</Pill>}
              >
                {r.category}
              </CardTitle>
              <div className={r.resolved ? "grid gap-6 md:grid-cols-2" : ""}>
                <div>
                  <div className="mb-4 flex flex-col gap-1 text-sm text-muted-foreground">
                    <span className="font-mono text-foreground">{r.id}</span>
                    <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {r.location}</span>
                    <span className="flex items-center gap-1.5"><Users className="size-4" /> {r.meToo} “me too” confirmations</span>
                    <span className="font-medium text-foreground">Status: {r.status}</span>
                  </div>
                  <ReportTimeline step={r.step} events={r.timeline} />
                </div>
                {r.resolved && (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <SitePhotoMock label="Before · 24 Nov" />
                      <SitePhotoMock after label="After · 28 Nov" />
                    </div>
                    <p className="text-xs text-muted-foreground">Drawn placeholders, not real photos. The authority must add an after photo to mark a report resolved.</p>
                  </div>
                )}
              </div>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </>
  );
}
