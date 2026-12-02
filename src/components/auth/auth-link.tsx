import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Text link between the account screens, tall enough to be tapped. */
export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "link" }), "h-10 justify-start px-0 underline md:h-8")}>
      {children}
    </Link>
  );
}
