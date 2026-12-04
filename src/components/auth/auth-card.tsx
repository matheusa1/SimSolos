import type * as React from "react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

type AuthCardProps = { title: string; description?: string; children: React.ReactNode; links?: React.ReactNode };

export function AuthCard({ title, description, children, links }: AuthCardProps) {
  return (
    <Card>
      <CardHeader>
        <h1 className="font-heading text-xl font-semibold tracking-tight">{title}</h1>
        <Description text={description} />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {children}
        <AuthLinks links={links} />
      </CardContent>
    </Card>
  );
}

function Description({ text }: { text?: string }) {
  if (!text) return null;
  return <CardDescription>{text}</CardDescription>;
}

function AuthLinks({ links }: { links?: React.ReactNode }) {
  if (!links) return null;
  return <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4">{links}</div>;
}
