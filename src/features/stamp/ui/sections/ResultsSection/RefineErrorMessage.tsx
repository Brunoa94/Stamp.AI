import { Paragraph } from "@/features/ui/paragraph";

/**
 * RefineErrorMessage
 *
 * The failed refinement, inside the panel: the translated API error
 * (including GENERATION_IN_PROGRESS), the timeout message or the fallback.
 */

interface PropsI {
  message: string | null;
}

export function RefineErrorMessage({ message }: PropsI) {
  if (!message) {
    return null;
  }

  return (
    <Paragraph variant="xs" role="alert" className="text-sm text-(--color-stamp-error)">
      {message}
    </Paragraph>
  );
}
