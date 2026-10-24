import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type ResultsCardHeaderProps = {
  id: string;
  title: string;
  description: string;
};

export function ResultsCardHeader({ id, title, description }: ResultsCardHeaderProps) {
  return (
    <CardHeader className="border-b">
      <CardTitle>
        <h3 id={id} className="text-base font-semibold">
          {title}
        </h3>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
  );
}
