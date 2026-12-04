"use client";

import { PageHeader, Stagger, StaggerItem } from "@/components/kit";
import { DoctorCard, type DoctorEntry } from "@/components/profile-cards";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { accountAnswers } from "@/lib/account-setup";
import doctors from "@/data/doctors.json";

export default function DoctorsPage() {
  const { state } = useDemo();
  const l = useL();
  return (
    <>
      <PageHeader title={l("Talk to a doctor", "ডাক্তারের সাথে কথা বলুন")} subtitle={l("Book a video consultation, any time, whatever your points.", "যেকোনো সময় ভিডিও কনসাল্ট বুক করুন, পয়েন্ট যা-ই থাকুক।")} />
      <Stagger className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {(doctors.doctors as DoctorEntry[]).map((d) => (
          <StaggerItem key={d.id}>
            {/* A doctor's own Profile answers (photo, fee, bio…) show here once saved (owner, 4 Dec 2026) */}
            <DoctorCard name={d.name} doctor={d} answers={accountAnswers(state.accountProfiles, "doctor", d.name)} />
          </StaggerItem>
        ))}
      </Stagger>
    </>
  );
}
