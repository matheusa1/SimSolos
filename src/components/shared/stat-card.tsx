import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type StatCardProps = {
  label: string;
  value: string;
  unit?: string;
  formula?: string;
  description?: string;
};

export function StatCard({ label, value, unit, formula, description }: StatCardProps) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="flex flex-wrap items-baseline gap-1 text-2xl font-semibold tabular-nums">
          <span>{value}</span>
          <StatUnit unit={unit} />
        </CardTitle>
      </CardHeader>
      <StatDetails formula={formula} description={description} />
    </Card>
  );
}

function StatUnit({ unit }: { unit?: string }) {
  if (!unit) return null;
  return <span className="text-sm font-normal text-muted-foreground">{unit}</span>;
}

function StatDetails({ formula, description }: { formula?: string; description?: string }) {
  if (!formula && !description) return null;
  return (
    <CardContent className="flex flex-col gap-1">
      <StatFormula formula={formula} />
      <StatDescription description={description} />
    </CardContent>
  );
}

function StatFormula({ formula }: { formula?: string }) {
  if (!formula) return null;
  return <code className="font-mono text-xs break-words text-muted-foreground">{formula}</code>;
}

function StatDescription({ description }: { description?: string }) {
  if (!description) return null;
  return <p className="text-xs text-muted-foreground">{description}</p>;
}
