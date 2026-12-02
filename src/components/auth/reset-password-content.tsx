import { PageFailureAlert } from "./forms/form-feedback";
import { InvalidResetLink } from "./forms/invalid-reset-link";
import { ResetPasswordForm } from "./forms/reset-password-form";
import type { ResetLink } from "./model/link-params";

export function ResetPasswordContent({ link }: { link: ResetLink }) {
  if (link.status === "invalidLink") return <InvalidResetLink alert={<PageFailureAlert message={link.message} />} />;
  return <ResetPasswordForm token={link.token} />;
}
