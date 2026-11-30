import { ptBR } from "@/i18n/pt-BR";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-rules";
import { fillTemplate } from "@/lib/format";
import { TextField } from "./text-field";

const texts = ptBR.auth.fields;

type AccountFieldProps = { value: string; error?: string; onValueChange: (value: string) => void };

export function EmailField(props: AccountFieldProps) {
  return <TextField {...props} id="email" label={texts.email} type="email" autoComplete="email" />;
}

export function NameField(props: AccountFieldProps) {
  return <TextField {...props} id="name" label={texts.name} type="text" autoComplete="name" />;
}

export function CurrentPasswordField(props: AccountFieldProps) {
  return (
    <TextField {...props} id="password" label={texts.password} type="password" autoComplete="current-password" />
  );
}

export function NewPasswordField({ label, ...props }: AccountFieldProps & { label: string }) {
  const hint = fillTemplate(texts.passwordHint, { min: MIN_PASSWORD_LENGTH });
  return (
    <TextField {...props} id="password" label={label} hint={hint} type="password" autoComplete="new-password" />
  );
}
