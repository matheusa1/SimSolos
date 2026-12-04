import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <main className={cn("flex-1 max-w-5xl w-full mx-auto px-4 md:px-8 py-6 md:py-10", className)}>
      {children}
    </main>
  );
}
