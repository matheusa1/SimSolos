interface PageContainerProps {
  children: React.ReactNode;
}

export function PageContainer({ children }: PageContainerProps) {
  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-8 py-6 md:py-10">
      {children}
    </main>
  );
}
