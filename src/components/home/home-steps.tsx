import { ptBR } from "@/i18n/pt-BR";

const { steps } = ptBR.home;

/** The three moments of the analysis flow, in order. */
export function HomeSteps() {
  return (
    <section aria-labelledby="home-steps-title" className="flex flex-col gap-4">
      <h2 id="home-steps-title" className="text-lg font-semibold">
        {steps.title}
      </h2>
      <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.items.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-medium">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
