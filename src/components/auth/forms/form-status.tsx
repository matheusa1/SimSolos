type PendingStatusProps = { isPending: boolean; message: string };

/** Always mounted, so screen readers announce the text when it appears. */
export function PendingStatus({ isPending, message }: PendingStatusProps) {
  return (
    <p role="status" className="sr-only">
      <PendingText isPending={isPending} message={message} />
    </p>
  );
}

function PendingText({ isPending, message }: PendingStatusProps) {
  if (!isPending) return null;
  return message;
}

/** Live regions of a form: the request in progress and the error of an already focused field. */
export function FormStatus({ errorAnnouncement, ...pending }: PendingStatusProps & { errorAnnouncement: string }) {
  return (
    <>
      <PendingStatus {...pending} />
      <p role="status" className="sr-only">
        {errorAnnouncement}
      </p>
    </>
  );
}
