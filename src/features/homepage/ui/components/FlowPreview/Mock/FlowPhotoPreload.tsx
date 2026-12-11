import { FLOW_PHOTO_IDS } from "@/features/homepage/lib/constants/flowPreview";
import { FlowPhoto } from "./FlowPhoto";

/**
 * FlowPhotoPreload
 *
 * Loads every demo photo out of sight, at the same size the steps request, so
 * the browser cache already holds each one when its step comes up.
 */
export function FlowPhotoPreload() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute size-px overflow-hidden opacity-0">
      {FLOW_PHOTO_IDS.map((photo) => (
        <FlowPhoto key={photo} photo={photo} isEager />
      ))}
    </div>
  );
}
