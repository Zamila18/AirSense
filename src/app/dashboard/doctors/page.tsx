"use client";

import { Stethoscope, Languages, Wallet } from "lucide-react";
import { Card, PageHeader, Pill, BtnLink, Stagger, StaggerItem } from "@/components/kit";
import doctors from "@/data/doctors.json";

export default function DoctorsPage() {
  return (
    <>
      <PageHeader title="Talk to a doctor" subtitle="Book a video consultation, any time, whatever your points." />
      <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {doctors.doctors.map((d) => (
          <StaggerItem key={d.id}>
            <Card className="flex h-full flex-col gap-4">
              <div className="flex items-center gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                  <Stethoscope className="size-7" />
                </span>
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-sm text-muted-foreground">{d.specialty}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {d.participating && <Pill tone="leaf">Participating doctor</Pill>}
              </div>
              <p className="text-sm text-muted-foreground">{d.about}</p>
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="flex items-center gap-2"><Languages className="size-4 text-muted-foreground" /> {d.languages.join(", ")}</span>
                <span className="flex items-center gap-2"><Wallet className="size-4 text-muted-foreground" /> ৳{d.fee} per video consult</span>
              </div>
              <BtnLink href={`/dashboard/consult/${d.id}`} className="mt-auto">See times and book</BtnLink>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </>
  );
}
