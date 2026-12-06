"use client";

import { AddSampleButton } from "./add-sample-button";
import { focusAddSample } from "./sample-focus";
import { SamplesPanel } from "./samples-panel";
import { SamplesStatus } from "./samples-status";
import { SyncFailedNotice } from "./sync-failed-notice";
import type { SamplesView } from "./use-samples-view";

/** Without a sampling, the discreet way to start one from what is on the form (CA02). */
function StartSampling({ samples }: { samples: SamplesView }) {
  if (samples.model) return null;
  const start = () => {
    samples.addSample();
    focusAddSample();
  };
  return <AddSampleButton onClick={start} className="self-start" />;
}

/** Everything about the sampling above the form; the save notice stays even without a panel (CA14). */
export function SamplingArea({ samples }: { samples: SamplesView }) {
  return (
    <>
      <SamplesStatus announcement={samples.announcement} />
      <SyncFailedNotice notice={samples.syncNotice} onRetry={samples.retrySync} />
      <SamplesPanel model={samples.model} samples={samples} />
      <StartSampling samples={samples} />
    </>
  );
}
