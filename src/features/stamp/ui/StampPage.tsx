"use client";

import { useEffect } from "react";
import {
  useStampFlowRun,
  useStampReset,
} from "../lib/hooks/useStampSelectors";
import { StampFormProvider } from "../lib/context/StampFormContext";
import { StampCanvas } from "./StampCanvas";

/**
 * StampPage
 *
 * Owns the form context and the cleanup effect only.
 * Navigation/animation is delegated to StampCanvas so that step changes
 * never cause StampFormProvider (and its React Hook Form context) to re-render.
 */
export function StampPage() {
  const { reset } = useStampReset();
  const { flowRunId } = useStampFlowRun();

  // Reset store state when page unmounts
  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  // A restart (the header's "Stamp it!" on this page) starts a new run, and
  // the key remounts every step so form fields and local state start fresh.
  return (
    <StampFormProvider key={flowRunId}>
      <StampCanvas />
    </StampFormProvider>
  );
}
