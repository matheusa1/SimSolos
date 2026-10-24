import type * as React from "react";

export type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight break-words md:text-3xl">{title}</h1>
        <PageDescription description={description} />
      </div>
      <PageActions actions={actions} />
    </header>
  );
}

function PageDescription({ description }: { description?: string }) {
  if (!description) return null;
  return <p className="text-sm text-muted-foreground md:text-base">{description}</p>;
}

function PageActions({ actions }: { actions?: React.ReactNode }) {
  if (!actions) return null;
  return <div className="flex flex-wrap items-center gap-2">{actions}</div>;
}
