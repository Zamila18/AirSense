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
      <PageHeader title="My reports" subtitle="Report dust, burning or smoke, and follow what happens next.">
        <BtnLink href="/dashboard/report/new"><Plus /> New report</BtnLink>
      </PageHeader>

      <Stagger className="grid gap-5">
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
          <StaggerItem key={r.id}>
            <Card className="h-full">
              <CardTitle
                icon={r.resolved ? BadgeCheck : Megaphone}
                action={r.resolved ? <Pill tone="leaf">Resolved</Pill> : <Pill tone="primary">In progress</Pill>}
              >
                {r.category}
              </CardTitle>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                    <span className="font-mono text-foreground">{r.id}</span>
                    <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {r.location}</span>
                    <span className="flex items-center gap-1.5"><Users className="size-4" /> {r.meToo} neighbours said “me too”</span>
                  </div>
                  {r.resolved ? (
                    <div className="grid grid-cols-2 gap-3">
                      <SitePhotoMock label="Before · 24 Nov" />
                      <SitePhotoMock after label="After · 28 Nov" />
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-muted p-4 text-sm font-medium">{r.status}</p>
                  )}
                </div>
                <ReportTimeline step={r.step} events={r.timeline} />
              </div>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </>
  );
}
