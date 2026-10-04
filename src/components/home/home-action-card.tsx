import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type HomeActionCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  cta: string;
  href: string;
};

export function HomeActionCard({ icon: Icon, title, description, cta, href }: HomeActionCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden="true" className="size-5" />
        </div>
        <CardTitle>
          <h2 className="text-lg font-semibold">{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto">
        <Link href={href} className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          {cta}
          <ArrowRight aria-hidden="true" data-icon="inline-end" />
        </Link>
      </CardContent>
    </Card>
  );
}
