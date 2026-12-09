# Iterative Design Refinement
* **Author:** bruno.afonso
* **Date:** 2026-12-09

## Overview

On step 4 of the Stamp design flow ("Your creation", Results), a registered user can open a panel under the selected image. The panel opens on click and sits inline on both desktop and mobile. In it the user types a new prompt to change the selected generated design. It has the same controls as the first prompt: the preservation slider (0-100) and the remove-background toggle. The request uses a separate refinement prompt template. It tells the model that the input is an existing design to iterate on, and it leaves out the photo-to-merchandise instructions. The preservation and background instructions are kept.

The selected image is a base64 PNG data URL. It is sent as the reference image to the existing `POST /api/generate-image` route with the same multipart fields as a first generation (`prompt`, `image`, `preservation`, `removeBackground`), plus a new `mode=refine` field. The server uses `mode` only to choose the prompt template. The route charges one coin through `spend_generation_credit` and refunds it on failure, as it does today.

Only one generation can run per user at a time, whether it is a first generation or a refinement and whichever tab or device sends it. The server enforces this rule. A second request while one is running fails with a 409 error, and the user sees a message telling them to wait for the current one to finish.

Loading and the result appear in place on step 4, with no move to the step-3 loading screen. Each refinement is added to the generated-results history (the "Previous creations" gallery and localStorage), so any earlier image can be refined again. The refine-submit click is tracked in analytics. Guests cannot refine. The existing "Re-synthesize" button (labelled "Repeat" in the UI) stays as the way to start over from the original upload on step 2. The author checks success by testing manually.

## Analysis

### Reviewer status

| Reviewer | Status |
| --- | --- |
| `egm-design` | completed |
| `egm-codebase-details` | completed |
| `egm-zoom-out` | completed |
| `egm-comprehension` | completed |
| `egm-implementation-readiness` | completed |
| `egm-structural` | completed |
| `egm-inventive-catalyst` | completed |

### What already works

- `resolveReferenceImageFile` already converts a `data:` URL into a File (`src/features/stamp/lib/helpers/imageGenerationHelpers.ts:21-33, 46-47`). It reads `uploadedImageUrl` only because the hook passes that value in (`useStampImageGeneration.ts:111`).
- The route checks image type from the file's first bytes, so PNG passes. It rejects files over 10 MB with a 413 (`route.ts:89`, `src/lib/images/imageUpload.ts:8`) and returns 401 for anonymous sessions (`route.ts:51-53`). Guests are blocked on the server with no new code.
- Generated outputs are about 1024 px PNGs, far below the 10 MB cap. The Vercel function body limit (4.5 MB) has not been confirmed and should be checked against the largest output.
- The auto-select effect in `ResultsSection.tsx:39-50` runs only when `selectedImageUrl` is empty, so appending a result does not conflict with it as long as the refine path sets the new URL itself.

### Blockers

1. **The generation hook is tied to navigation** (raised by 5 of 7 lenses). `handleGenerate` calls `nextStep()` before the request (`useStampImageGeneration.ts:105`), calls `nextStep()` again 800 ms after success (`:150-152`) and calls `goToStep(2)` on failure (`:158`). If step 4 called it, the user would move to step 5 and then step 6. Refinement needs a code path with no navigation that takes the reference URL as a parameter. No lens recommended adding a `mode` flag to the existing hook.
2. **The shared `isGenerating` and `generationProgress` flags.** These live in `stampFlowStore`. `SynthesisForm` reads `isGenerating` and the step-3 screen reads `generationProgress`. If refinement set them, the step-2 button would show "generating" and the step-3 bar would move. Refinement should use its mutation's `isPending`, as `.claude/rules/architecture.md` requires, and keep a `useRef` only to reject a double click synchronously. `isGeneratingRef` belongs to one hook instance, and step 2 stays mounted (`StampCanvas.tsx:57-88`). A refinement and a first generation therefore do not block each other. The brief has to state whether both may run at the same time.
3. **localStorage quota.** `generatedImagesStorage.ts` keeps up to 20 base64 PNGs (`:13, :93`), at about 1-3 MB each. Browsers allow about 5 MB per origin. `addStoredImage` rewrites the whole array, catches the quota error and only logs a warning (`:95-100`). The newest image is the one dropped, while older ones stay. Refinement creates more images, so this limit will be hit early, and the promise to refine any earlier image after a reload fails without any message to the user.

### Major risks

4. **Selection changes during a refinement.** Today success calls `setSelectedImageUrl(result)` unconditionally. While a refinement is running, the user can pick another gallery image or press "Use this design", which moves to step 5. The late result could then replace the design step 5 uses. The inline panel would also jump to the newly selected image while the request is still running.
5. **Quality drift from the template.** Each round re-applies "Edit the provided image into a merchandise design" (`openaiImageService.ts:67`), "bold, high-contrast colors" and "Center the subject (70-80% of canvas)" (`:74`). Replicate also runs at `quality: "low"` on every call. Over several rounds this can raise saturation, lose detail and re-crop the design. With remove-background off, the template asks to "Include background ... from the original image" (`:43`). For a transparent source this can make the model invent a background. **Resolved by author:** refinements use their own template (see Key Decisions 7).
6. **Client timeout shorter than the server deadline.** The client gives up at 90 s (`constants/imageGeneration.ts:8`), and the server allows 100 s (`route.ts:18`). A generation that finishes in that gap charges a coin while the user sees a timeout. This bug exists today, and repeated refinements make it more likely.
7. **"Refine" next to "Repeat".** Users see "Repeat", not "Re-synthesize" (`results.reSynthesize` in `src/i18n/messages/en.json`). Nothing tells them that "Repeat" discards the refined chain and goes back to the original photo.
8. **The slider's meaning on a design.** The tooltip says the slider keeps "the original image". During a refinement the input is the current design. The default value for refinement is also undecided. Below about 40, the image is effectively regenerated.
9. **No visible coin cost.** Neither step 2 nor step 4 states that one generation costs one coin. In a refinement loop, users can spend coins without noticing. Step 4 has none of the guest and coin checks that step 2 has (`isRegisteredUser`, `useUserCoins`, `getCoinsOverlayState` in `SynthesisSection.tsx:41-51`).
10. **Shared controls live in the wrong folder and have fixed DOM ids.** `PreservationSlider` and `PromptInput` take only props, but they hard-code the ids `"preservation"` and `"prompt-input"` (`PreservationSlider.tsx:38`, `PromptInput.tsx:29`). The remove-background row is written inline in `SynthesisForm.tsx:101-124`. Steps 2 and 4 are in the page at the same time, so reusing these as they are duplicates ids and breaks the label links. Once two sections use them, `architecture.md` requires them to move to `stamp/ui/components/`.
11. **Analytics mixing.** The complete and failed mappers hard-code `step: "generation"` (`stampFlowMappers.ts:69, :85`). `usedReferenceImage` is computed from `uploadedImageUrl` (`useStampImageGeneration.ts:137`). Without a client-side marker, refinements count as first generations in the funnels. Event names are a closed union in `src/shared/types/analytics.ts:1-29`, so a new event name has to be added there.
12. **Mobile footer.** `useRegisterMobileAction(4, ...)` in `ResultsActions.tsx:28-33` already uses both footer slots, and the store keeps one action per step. The refine submit button has to sit inside the panel. The `pb-56` spacing and the soft keyboard can hide that button under the footer.
13. **The skipped upload as a "creation".** `useSkipGeneration` adds the raw uploaded photo to `generatedResults` as a stand-in (`useSkipGeneration.ts:57-73`). Refining it is really a first generation that skipped step 2. The brief has to state whether that is allowed. It should use a typed flag for this, not a string match on `enhancedPrompt`.

### Nits

- The mutation always shows the hard-coded English toast "Image generated successfully!" (`imageGenerationQueries.ts:24`). Refinements would show it too.
- Gallery keys use the index plus `imageUrl.slice(-20)` (`ResultsGallery.tsx:45`). Every PNG data URL ends with the same bytes, so the key is effectively the index, and adding a result remounts every thumbnail.
- `addGeneratedResult` drops a result whose `imageUrl` is already in the list (`stampFlowStore.ts:151-156`).
- `enhancedPrompt` flows into product creation (`useStampProductCreation`). If the client wraps the user's text, store the raw prompt separately so the wrapper text does not reach product metadata.
- "Previous creations" appears only with two or more results. After the first refinement it appears suddenly and includes the image on screen.
- Show the 500-character counter in the panel, as on step 2, and give the prompt field a placeholder about changing this design.

### Contradictions and proposed resolutions

| Contradiction | Proposed resolution (stays within the author's constraints) |
| --- | --- |
| Same template, but quality drifts over rounds | **Resolved by author:** a separate server-side refinement template, chosen by `mode=refine`. It says the input is an existing design to iterate on and leaves out the "edit into a merchandise design", "bold, high-contrast" and "center 70-80%" lines. Tune the wording by eye over chains of 3-5 rounds. |
| No concurrent generations per user, but the current guard covers one hook instance only | **Resolved by author:** the server enforces one running generation per user and returns 409 otherwise. The client also disables submit while its own request is pending. |
| Keep every refinement, but storage is about 5 MB | **Resolved by author:** first in, first out. On a quota error, delete the oldest entry and retry until the newest one fits. IndexedDB stays a possible later change. |
| In-place loading, but the selection can change | Record the source URL in the mutation variables at submit. While a refinement is pending, disable "Use this design" and "Repeat". On success, always add the result, but select it only if the selection still equals the source. |
| Same controls, but the slider means something else on a design | Open the panel with a higher preservation default (for example 80). Preset remove-background to match the source. Use refine-specific tooltip text. |
| Inline panel, but the mobile footer takes space | Keep the panel collapsed by default (design-system `Disclosure`). Scroll it into view when it opens. Keep submit inside the panel and set the footer's primary action to `loading` while pending. |

## Goals vs. Non-Goals

**Goals**
- A registered user can refine the selected image from step 4 and stay on step 4 while it loads and after it finishes.
- The panel has the same prompt, preservation slider and remove-background toggle as step 2. The server uses a separate refinement template, chosen by `mode=refine`.
- Only one generation (first or refinement) runs per user at a time, enforced on the server. A second request gets a 409 and a clear message.
- One coin per refinement, with a refund on failure, through the existing route.
- Each refinement is added to the in-memory history and to localStorage. Any earlier result can be selected and refined again.
- The refine-submit click is tracked in analytics.
- "Repeat" (Re-synthesize) still goes back to step 2 with the original upload.
- On a failure the user stays on step 4 with an inline error, the prompt is kept, and the refund is confirmed.

**Non-Goals**
- Server-side analytics or pricing that depends on refinements. The server reads `mode` only to choose the template.
- Refinement for guests.
- New pricing, discounts or free refinements.
- Recording lineage (parent and child chains), undo or version trees. If an optional `parentId` field is added later, it must stay optional so stored entries without it still load.
- Changing what "Repeat" does.
- Raising the global Replicate quality setting. That is a cost decision for every generation.
- Automated tests as the acceptance gate. The author tests manually. One case in `tests/acceptance/specs/stamp.spec.mjs` is optional.

## Alternatives Weighed

- **Reuse step 2: a "Refine this design" button sets the selected image as the reference and goes to step 2** (proposed by the zoom-out lens as the smallest version). It reuses the form, the step-3 loading and the return to step 2 on failure, with no new controls. Its costs: either the original upload is overwritten (step 1 preview, `useSkipGeneration` and "Repeat" all change), or a new `referenceImageUrl` override is needed in the store. Step 2 also has no preview of the image being refined. Rejected by author: the author wants in-place loading on step 4 with no step jump.
- **Jump to the step-3 loading screen during a refinement.** Rejected by author: the author wants in-place loading.
- **A separate refinement endpoint.** Not chosen: a `mode` field on the existing route reuses the auth, the size check, the coin charge, the refund and the deadline.
- **Reusing the first-generation template for refinements.** Rejected by author: it repeats the photo-to-merchandise instructions on a finished design. Refinements get their own prompt that says to iterate on the given image.
- **A client-side prompt wrapper so the server cannot tell refinements apart** (first-round proposal). Rejected by author: the author wants a dedicated refinement prompt on the server.
- **Allowing a refinement and a first generation to run at the same time.** Rejected by author: one generation per user at a time, with an error for the second one.
- **A browser-only guard against concurrent generations.** Not chosen: it covers one tab only, and the author's rule is per user.
- **Discounted or free refinements.** Rejected by author: the author chose the same one-coin price.
- **Guest refinement.** Rejected by author: excluded, because guests cannot generate at all today.
- **A text-only refine panel without the slider and toggle.** Rejected by author: the author chose the same controls as the first prompt.
- **A third mobile footer action for Refine.** Rejected by author: the author chose an inline panel. The footer also keeps one action per step, and step 4 already uses both slots.
- **A `mode="refine"` or `compact` flag on `SynthesisForm` or `useStampImageGeneration`.** Not chosen: it goes against the project's preference for splitting components per mode instead of mode flags.
- **IndexedDB for image bytes now.** Deferred by author in favour of first-in, first-out eviction. IndexedDB removes the quota problem, but it makes loading async and needs a migration.

## Key Decisions & Staging for Next Steps

**Decisions to confirm before building (proposed defaults in brackets)**
1. Hook split: a navigation-free core (resolve reference, timeout, mutation, history and storage append, coin invalidation, analytics) shared by `useStampImageGeneration` (keeps step navigation and progress) and a new `useStampRefine` in `lib/hooks/`. [Yes]
2. Refinement loading state: the mutation's `isPending` and `error`, not the store's `isGenerating`. [Yes]
3. **Decided by author:** no two generations run at the same time for one user, across tabs and devices. The server returns 409 `GENERATION_IN_PROGRESS` before charging a coin. The client disables submit while its own request is pending and shows the 409 as an inline message. The server mechanism is still open: either a `settled_at` column on `generation_credit_debits` (set on success, and set by the refund) plus a check in `spend_generation_credit` for an unsettled debit younger than the 100 s deadline, or a per-user row lock. The time limit makes sure a crashed request cannot block the user for ever. This needs a Supabase migration.
4. After success: [select the new image only if the selection still equals the source. Put the result first in the gallery, clear the prompt and keep the panel open.]
5. While pending: [disable "Use this design", "Repeat" and the gallery thumbnails, and set the mobile footer primary action to `loading`.]
6. **Decided by author:** first in, first out. On `QuotaExceededError`, delete the oldest entry and retry until the newest one fits. Keep the 24 h TTL. Track a save that fails even with one entry left.
7. **Decided by author:** add a new `OpenAIImageService.refineDesign` method with its own template, chosen when the route receives `mode=refine`. The template says the input is an existing design to iterate on, applies only the requested change, and keeps the preservation and background instructions. It leaves out the photo-to-merchandise requirements. With remove-background off and a transparent input, it must not invent a background. Validate `mode` on the server against `"initial" | "refine"`, and require an image when it is `refine`.
8. Slider default in the panel: [80, with refine-specific tooltip text]. Remove-background default: [match the source image].
9. Guests: [hide the trigger and use the same `isRegisteredUser` check as step 2], or show it locked behind the login overlay. Pick one.
10. Labels: [trigger "Refine this design"; rename "Repeat" to "Start over from my photo", or keep "Repeat" and add a hint]. Show "1 coin, N left" next to the refine submit button, and disable it at 0 coins with the existing overlay copy.
11. Analytics: [new `stamp_refine_submit` event in `src/shared/types/analytics.ts` with a mapper in `stampFlowMappers.ts` (prompt length, preservation, removeBackground). An optional client-side `source` field on the start, complete and failed events keeps the funnels clean.] The author's minimum is the click event alone.
12. Stand-in (skipped) results: [hide the refine trigger for them, using a typed flag].
13. Timeout: [raise the client timeout above the 100 s server deadline, for example 110 s, still under `maxDuration` 120]. This fixes an existing bug, so it may ship separately.

**Staging (each stage can ship on its own)**
- **S1: refactor with no visible change.** Split the hook core from navigation. Fix the client timeout.
- **S1b: server.** Add the migration and RPC check for one running generation per user (409), the `mode` field and `refineDesign` template. Map the 409 to a translated message on the client.
- **S2: shared controls.** Move `PromptInput` and `PreservationSlider` to `stamp/ui/components/` with ids passed as props. Extract the remove-background field. Move the coins overlays if step 4 reuses them.
- **S3: storage.** Evict on a quota error. Give gallery keys a stable id.
- **S4: the panel.** In `ResultsSection/`, add `RefinePanel` (a `Disclosure` shell), `RefinePromptField`, `RefineControls`, `RefineSubmitButton` and a separate `RefineGuestNotice`, with no mode flags. Add in-place loading, the inline error, the pinned source, the history append and the coin display.
- **S5: analytics, mobile and copy.** Add the refine event, the mobile scroll and footer loading state, refine-specific i18n strings and a refine-specific success toast.

**Manual test checklist for the author**
1. Refine once: the user stays on step 4, the new image is selected and first in the gallery, and the balance drops by 1.
2. Refine an older gallery image.
3. Force a failure (for example go offline): an inline error appears, the coin is refunded and the user stays on step 4.
3b. Start a generation in one tab and a refinement in another: the second one fails with the "already generating" message, and no coin is charged for it.
4. With 0 coins, submit is disabled and the overlay text appears.
5. Double-click submit: only one coin is charged.
6. Click the gallery or "Use this design" during a refinement: the agreed behaviour from decision 5 happens.
7. Refine 10 or more times, reload, and check that the newest images survive with no silent console warnings.
8. Refine the same design 3-5 times in a row and compare colors, cropping and background against the first result.
9. Refine a transparent design with remove-background off.
10. As a guest, there is no refine control (or the locked state, per decision 9).
11. On a mobile viewport, the panel opens inline, the submit button is not hidden behind the footer, and the keyboard does not cover it.
12. "Repeat" still returns to step 2 with the original photo.
