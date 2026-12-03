"use client";

// The old public pages now live as sections of the homepage (DESIGN.md #5).
// Static export has no server redirects, so each old address sends the browser on.
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function HashRedirect({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/#${id}`);
  }, [router, id]);
  return (
    <div className="container-wide grid min-h-[50dvh] place-items-center text-center">
      <p className="text-muted-foreground">
        {label} is now on the homepage.{" "}
        <Link href={`/#${id}`} className="font-medium text-foreground underline underline-offset-4">Go to {label}</Link>
      </p>
    </div>
  );
}
