import { FocusedFailureAlert } from "@/components/auth/forms/form-feedback";

/** Why a change did not reach the account (CA23); takes focus when it appears. */
export function ChangeFailure({ message }: { message: string | null }) {
  if (message === null) return null;
  return <FocusedFailureAlert message={message} />;
}
