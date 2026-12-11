# Iterative Design Refinement

*   **Author:** bruno.afonso
*   **Status:** Implemented
*   **Date:** 2026-12-09

--------------------------------------------------------------------------------

## Overview

In the Stamp design flow, a registered user uploads a photo (or skips it), types a prompt on step 2, and gets a generated design on step 4 ("Your creation"). This design adds a way to change that generated design with a follow-up prompt. The user opens a panel under the selected image on step 4, types what to change, and the selected design, not the original photo, is sent as the reference image. The result loads and appears on step 4. Each result joins the "Previous creations" gallery, so any earlier design can be refined again. The existing "Repeat" button still starts over from the original photo on step 2.

## The Problem

Once a design is generated, the user can only accept it or start over. "Repeat" (`goToStep(2)` in `ResultsSection.tsx`) sends them back to the prompt form, and the next generation edits the original upload again. If a design is mostly right but needs one change, such as removing an object or changing a colour, the user has to rewrite the whole prompt and hope that the parts they liked come back. Each attempt costs a coin. Nothing they liked about the earlier result carries over, because the model never sees it.

The proposed solution: let the user send the selected generated design back to the same generation route as the reference image, with a new prompt and a refinement-specific prompt template, and show the result in place on step 4.

## Goals

*   A registered user can refine the selected design from step 4 and stays on step 4 while it loads, after it succeeds and after it fails.
*   The refine panel is collapsed by default, opens on click, and sits inline under the image on desktop and mobile.
*   The panel has the same controls as step 2: the prompt field (500-character limit), the preservation slider and the remove-background toggle.
*   The server uses a separate refinement prompt template, chosen by a `mode=refine` field. The template tells the model that the input is an existing design to iterate on. It does not repeat the photo-to-merchandise instructions.
*   A refinement costs one coin, the same as a first generation, and is refunded on failure through the existing route.
*   A user can have only one generation running at a time (first generation or refinement), across all tabs and devices. A second request is rejected with a 409 before any coin is charged, and the user sees a message telling them to wait.
*   Every refinement is added to the in-memory results and to localStorage. Any result in the gallery can be selected and refined again.
*   When localStorage is full, the oldest saved images are deleted first (first in, first out) until the newest one fits.
*   The refine-submit click is tracked in analytics.
*   "Repeat" keeps its current behaviour (back to step 2 with the original upload) and is renamed "Start over from my photo".
*   The refine submit button reads "Refine my design" and shows how many coins are left.
*   While a refinement runs, the other step-4 controls are disabled.
*   The refine trigger is hidden for guests and for skipped-upload stand-ins.

## Non-Goals

*   Refinement for guests. Guests cannot generate today, and the route already returns 401 for them.
*   Discounted or free refinements, or any pricing that differs from first generations.
*   Server-side analytics or reporting on refinements. The server reads `mode` only to choose the prompt template.
*   Lineage tracking (parent and child links between designs), undo, or a version tree.
*   Moving image storage to IndexedDB or to the server.
*   Changing the Replicate quality setting for all generations.
*   Changing what "Repeat" does (only its label changes).
*   Automated tests as the acceptance gate. The author tests manually. Unit tests are written during development and deleted before commit, as the project workflow requires.

## Open Questions

None. Decisions made while drafting:

*   **Concurrency guard**: a `settled_at` column on `generation_credit_debits` (option A in the Technical Plan).
*   **Preservation slider in the panel**: kept, starting at 50, the same as step 2.
*   **Remove-background toggle in the panel**: starts on, the same as step 2.
*   **Skipped-upload stand-ins**: the refine trigger is hidden for them, using a typed `isUploadedOriginal` flag on the result.
*   **While a refinement runs**: "Use this design", "Start over" and the gallery thumbnails are disabled, so the result is always selected when it arrives.
*   **Labels**: "Repeat" is renamed "Start over from my photo". The refine submit button reads "Refine my design" and shows the remaining balance.
*   **Guests**: the refine trigger is hidden.

## Critical User Journeys (CUJs)

### CUJ 1: Refine the current design

*   **Given**: A registered user with at least one coin is on step 4, and a generated design is selected.
*   **When**: They open the refine panel, type "make the background blue", keep or change the slider and toggle, and submit.
*   **Then**: They stay on step 4 and see a loading state on the image. When it finishes, the new design is shown and selected, appears first in "Previous creations", is saved to localStorage, and the coin balance drops by one. The refine click is recorded in analytics.

### CUJ 2: Refine an earlier design

*   **Given**: A registered user on step 4 has three designs in "Previous creations".
*   **When**: They select the first (oldest) design and submit a refinement.
*   **Then**: The oldest design is sent as the reference, not the one shown before. The result is added to the gallery, and the other designs stay.

### CUJ 3: A refinement fails

*   **Given**: A registered user submits a refinement.
*   **When**: The model fails, times out or blocks the content.
*   **Then**: The user stays on step 4 with an inline error message. Their prompt is still in the field, the coin is refunded, and the balance shown is refreshed.

### CUJ 4: A second generation while one is running

*   **Given**: A registered user has a generation running in one tab.
*   **When**: They submit a refinement (or a first generation) in another tab or device.
*   **Then**: The server rejects it with 409 before charging a coin. The second tab shows a message telling them to wait for the running generation.

### CUJ 5: Storage is full

*   **Given**: localStorage already holds as many saved designs as fit.
*   **When**: A new refinement succeeds.
*   **Then**: The oldest saved designs are deleted one at a time until the new design fits. After a reload, the newest design is still there.

### CUJ 6: Start over

*   **Given**: A user on step 4 has refined a design twice.
*   **When**: They press "Start over from my photo".
*   **Then**: They go back to step 2 with the original upload as the reference, as today. Their refined designs stay in the gallery.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

The design reuses the existing generation path end to end: the same React Query mutation, the same client service and mapper, the same route, the same coin receipt and refund. It adds four things: a navigation-free refine hook on the client, a `mode` field that picks a refinement prompt on the server, a "settled" mark on coin receipts that lets the database refuse a second running generation, and first-in, first-out eviction in localStorage.

### Data flow

```text
 Step 4 "Your creation"
 ┌──────────────────────────────────────────────────────────────┐
 │ ResultsImage (selected design, loading overlay while pending)│
 │ RefinePanel (Disclosure, collapsed by default)               │
 │   prompt · preservation slider · remove-background · submit  │
 │ ResultsGallery ("Previous creations")                        │
 │ ResultsActions ("Use this design" · "Repeat")                │
 └───────────────┬──────────────────────────────────────────────┘
                 │ submit (sourceImageUrl pinned at click)
                 ▼
 useStampRefine ── analytics: stamp_refine_submit
   │  data: URL ──resolveReferenceImageFile──▶ File (PNG)
   ▼
 useImageGeneration (mutation) ─▶ ImageGenerationService ─▶ POST /api/generate-image
                                     formData: prompt, image, preservation,
                                               removeBackground, mode=refine
                 ┌───────────────────────────────────────────────┐
                 │ route.ts                                      │
                 │ 1. auth (401 for guests)                      │
                 │ 2. validate prompt, image, mode               │
                 │ 3. spend_generation_credit ──┐                │
                 │      409 GENERATION_IN_PROGRESS (no charge)   │
                 │      402 INSUFFICIENT_COINS / 429             │
                 │ 4. mode=refine ? refineDesign : generateImage │
                 │ 5a. success ─▶ settle_generation_credit       │
                 │ 5b. failure ─▶ refund_generation_credit       │
                 └───────────────────────────────────────────────┘
                 │
                 ▼
 useStampRefine on success:
   addGeneratedResult (store, newest first) · addStoredImage (FIFO eviction)
   select the result (controls were locked while pending)
   invalidate coins query
```

### Client: splitting generation from navigation

`useStampImageGeneration.handleGenerate` today does three jobs: it runs the request, it records the result, and it drives step navigation (`nextStep()` before the request, `nextStep()` 800 ms after success, `goToStep(2)` on failure). It also reads `uploadedImageUrl` itself and writes the shared store flags `isGenerating` and `generationProgress`, which steps 2 and 3 display.

The request and recording part moves into a shared function, `runStampGeneration`, in `lib/helpers/`. It takes the reference image URL, prompt, preservation, removeBackground and mode. It resolves the reference file, calls the mutation with the client timeout, and on success adds the result to the store and to localStorage. It does no navigation and touches no store loading flags. Its callers:

*   `useStampImageGeneration` (step 2) keeps its navigation, its progress simulation and the store's `isGenerating`, and calls the shared function with `uploadedImageUrl` and `mode: "initial"`. Its behaviour does not change.
*   A new `useStampRefine` (step 4) calls it with the pinned source image URL and `mode: "refine"`. Its loading and error state come from its own `useImageGeneration()` mutation instance (`isPending`, `error`), as `.claude/rules/architecture.md` requires for server state. A `useRef` blocks a double click before React re-renders.

Two separate hooks are used instead of a `mode` prop on one hook, following the project preference for splitting per mode over mode flags.

**Pinned source image and locked controls.** The URL of the selected design is captured when the user submits and passed through the call. While a refinement is pending, "Use this design", "Start over from my photo", the gallery thumbnails and the panel fields are disabled, so the selection cannot change. On success, the new result is added to the gallery and selected.

**Client timeout.** `IMAGE_GENERATION_TIMEOUT_MS` (90 s) is shorter than the server deadline `GENERATION_DEADLINE_MS` (100 s). A design that finishes between the two charges a coin while the client shows a timeout. It is raised to 110 s, which is still under the route's `maxDuration` of 120 s. This fixes the bug for first generations too. Once the client outlasts the deadline it receives the route's 504, so the generate mutation sets `retry: false`: the app-wide `retry: 1` would otherwise resend the request, spend a second coin and leave a generation running after the client gives up.

### Client: the refine panel

The panel lives in `ResultsSection/` and is made of single-purpose components: a `RefinePanel` shell built on the existing stamp `Disclosure` component, a prompt field, the controls (slider and remove-background toggle), and a submit button. The step-2 controls are reused, not copied:

*   `PromptInput` and `PreservationSlider` move from `SynthesisSection/` to `stamp/ui/components/`, because two sections now use them (`architecture.md`). Their hard-coded DOM ids (`"prompt-input"`, `"preservation"`) become an `id` prop. Steps 2 and 4 are mounted on the page at the same time, so fixed ids would duplicate and break the label links.
*   The remove-background row written inline in `SynthesisForm` becomes a `RemoveBackgroundField` component in `stamp/ui/components/`, also with an `id` prop.

The panel only renders for registered users, using the same `isRegisteredUser` check as step 2, and only when the selected result is not a skipped-upload stand-in (`isUploadedOriginal` is not true). The slider starts at 50 and the toggle starts on, the same as step 2. The submit button reads "Refine my design" and shows the remaining balance below it. The submit button is disabled with no coins, using the same `useUserCoins` and `getCoinsOverlayState` logic as step 2. On mobile, the panel sits inline under the image, scrolls into view when opened, and keeps its own submit button, because both step-4 footer slots are taken. While pending, the footer's primary action shows `loading`.

**In-place loading and errors.** While pending, `ResultsImage` shows an overlay with a spinner and a live-region status message over the source design. On failure, the panel shows an inline error built from the mutation error and keeps the prompt text. The mutation's generic English toast ("Image generated successfully!") is not shown for refinements. `useImageGeneration` takes an optional success message, and the refine hook passes a translated one.

### Server: the `mode` field and the refinement prompt

The route reads an optional `mode` form field. Allowed values are `"initial"` (default when missing, so older clients keep working) and `"refine"`. Anything else returns 400. `mode=refine` without an image returns 400.

For `mode=refine`, the route calls a new `OpenAIImageService.refineDesign(imageBuffer, mimeType, prompt, preservation, removeBackground)`. Its template:

*   says the image is an existing finished design and asks the model to iterate on it, applying only the requested change;
*   keeps the existing preservation instruction (same five levels) and background instruction;
*   leaves out "Edit the provided image into a merchandise design", "bold, high-contrast colors" and "Center the subject (70-80% of canvas)", which would compound with each round;
*   with remove-background off, says to keep the image's existing background (or its transparency) instead of "Include background ... from the original image", so a transparent design does not gain an invented background.

`refineDesign` calls the same `generateDesignOnReplicate` as the other two methods, and the acceptance mock still applies. The response shape does not change.

### Server: one running generation per user (option A)

A migration adds `settled_at TIMESTAMPTZ` to `generation_credit_debits` and changes the credit functions:

*   `spend_generation_credit` already locks the user's `profiles` row with `FOR UPDATE`, so two requests from the same user run its body one after the other. After that lock, and before the balance check, it checks for a debit of this user with `settled_at IS NULL AND refunded_at IS NULL AND created_at > now() - interval '120 seconds'`. If one exists, it raises an error with a new code, `PT409`, and charges nothing.
*   A new `settle_generation_credit(p_debit_id UUID)` sets `settled_at = now()` when it is still null. It is service-role only, like the other two. The route calls it after a successful generation and before responding. If it fails, the route logs it with `captureError` and still returns the image. The user has paid and has the design, and the 120 s cutoff releases the block.
*   `refund_generation_credit` is unchanged. A refunded debit already counts as finished, because the check requires `refunded_at IS NULL`.

The 120 s cutoff equals the route's `maxDuration`. A request that crashes before settling or refunding blocks the user for at most 120 s. Existing debit rows have `settled_at` null but are older than 120 s at deploy time, so they never block anyone.

The route maps `PT409` to HTTP 409 with `{ error: "GENERATION_IN_PROGRESS" }`. The client adds `GENERATION_IN_PROGRESS` to the error-code list in `src/shared/constants/errorMessages.ts` and to the three locale files, so both step 2 and step 4 show a translated "A design is already being generated. Wait for it to finish." Step 2 on a 409 goes back to step 2 as it does for any failure today.

### Client storage: first in, first out

`addStoredImage` keeps its order (newest first, at most 20 entries, 24 h TTL). When `localStorage.setItem` throws a quota error, it drops the oldest entry and tries again, until the write succeeds or only the new entry is left. If even the single new entry does not fit, it logs a warning as today. The store's `addGeneratedResult` is not limited by localStorage, so the gallery still shows the design for the current session.

### Analytics

A new event name `stamp_refine_submit` is added to `AnalyticsEventNameT`, with a mapper in `stampFlowMappers.ts` (prompt length, preservation, removeBackground). It fires on the refine submit click, before the request. That is the author's only analytics requirement. The existing complete and failed events are not fired by the refine path, so the first-generation funnel is not mixed with refinements.

## Alternatives Considered

### Alternative A: Send the selected design back to step 2

A "Refine this design" button on step 4 sets the selected design as the reference image and goes to step 2. The existing form, the step-3 loading screen and the return to step 2 on failure are reused.

*   **Pros**: The smallest change. No new controls, no hook split, no in-place loading.
*   **Cons**: Either the original upload is overwritten, which changes the step-1 preview, `useSkipGeneration` and "Repeat", or a new reference-image override is needed in the store. Step 2 has no preview of the design being refined. The user leaves the screen where they compared designs.
*   **Reason for Rejection**: Rejected by author: the user should stay on "Your creation" while the refinement loads and see the result there.

### Alternative B: Use the step-3 loading screen for refinements

*   **Pros**: Reuses the existing progress screen.
*   **Cons**: Moves the user away from step 4 and back again. On failure, today's code sends them to step 2 and loses the refine context.
*   **Reason for Rejection**: Rejected by author: loading happens in place on step 4.

### Alternative C: Reuse the first-generation prompt template for refinements

*   **Pros**: No server change. The server does not need to tell refinements apart from first generations.
*   **Cons**: The template repeats "edit into a merchandise design", "bold, high-contrast colors" and "center 70-80%" on a design that already followed them. Over several rounds, colours over-saturate and the design is cropped again. With remove-background off, it asks for the background "from the original image", which a transparent design does not have.
*   **Reason for Rejection**: Rejected by author: refinements get their own prompt that tells the model to iterate on the given image.

### Alternative D: A client-side prompt wrapper, with the server unchanged

The client adds "this is already the finished design, apply only: ..." in front of the user's text and sends it as a normal generation.

*   **Pros**: No server change.
*   **Cons**: The server still wraps the text in the photo-to-merchandise template, so the conflicting instructions remain. The wrapper text would also flow into `enhancedPrompt` and product metadata.
*   **Reason for Rejection**: Rejected by author: the refinement prompt is a server-side template.

### Alternative E: A separate refinement endpoint

*   **Pros**: A clear split between the two kinds of request.
*   **Cons**: Duplicates auth, size and type checks, the coin charge, the refund and the deadline handling.
*   **Reason for Rejection**: Not chosen: a `mode` field on the existing route reuses all of that with one branch.

### Alternative F: Block parallel generations in the browser only

*   **Pros**: No migration.
*   **Cons**: Covers one hook instance in one tab. A second tab or device can still start a second generation.
*   **Reason for Rejection**: Rejected by author: the rule is one running generation per user, which only the server can enforce.

### Alternative G: Allow a refinement and a first generation to run at the same time

*   **Pros**: No server change and no 409 handling.
*   **Cons**: Two requests charge two coins at once, and the results race to set the selected design.
*   **Reason for Rejection**: Rejected by author: one generation per user at a time, with an error for the second.

### Alternative H: A `generation_started_at` column on `profiles`

Set inside `spend_generation_credit` under the existing row lock, cleared on settle or refund.

*   **Pros**: One column, read under a lock the function already takes.
*   **Cons**: Puts generation state on the profile, separate from the debit it belongs to. A late settle from an old request could clear the lock of a newer one unless the clear also checks the debit id.
*   **Reason for Rejection**: Rejected by author: chose `settled_at` on the debit receipt (option A), which keeps the state on the receipt it describes.

### Alternative I: A `generation_locks` table

One row per user with `debit_id` and `expires_at`, taken over when expired and deleted on settle or refund.

*   **Pros**: Explicit expiry, kept apart from profiles and receipts.
*   **Cons**: A new table with its own RLS and grants that must stay in step with the credit functions.
*   **Reason for Rejection**: Rejected by author: chose `settled_at` on the debit receipt (option A).

### Alternative J: Move image storage to IndexedDB now

*   **Pros**: Removes the roughly 5 MB localStorage limit. Images can be stored as Blobs, not base64 text.
*   **Cons**: Reads become async, which affects `useLoadCachedImages` and the auto-select effect. Existing localStorage entries need migrating.
*   **Reason for Rejection**: Rejected by author: first-in, first-out eviction in localStorage for this version. IndexedDB remains a future improvement.

### Alternative K: Discounted or free refinements

*   **Pros**: Encourages refinement.
*   **Cons**: Every refinement is a full model call that costs the same to run. Needs separate pricing logic and abuse limits.
*   **Reason for Rejection**: Rejected by author: a refinement costs one coin, like a first generation.

### Alternative L: Refinement for guests

*   **Reason for Rejection**: Rejected by author: guests cannot generate at all today, and the route returns 401 for them.

### Alternative M: A third mobile footer action for "Refine"

*   **Pros**: Always visible on mobile.
*   **Cons**: The footer keeps one primary and one secondary action per step, and step 4 already uses both.
*   **Reason for Rejection**: Rejected by author: the panel sits inline under the image on mobile too.

### Alternative N: A `mode` prop on `SynthesisForm` or `useStampImageGeneration`

*   **Pros**: Less code moved.
*   **Cons**: One component or hook branches on mode for navigation, loading state and layout.
*   **Reason for Rejection**: Not chosen: the project splits components and hooks per mode instead of adding mode flags.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Security**: Guests are still blocked by the route (401). The new `settle_generation_credit` function is service-role only, like the other credit functions. `mode` is validated against a fixed list. A refinement sends a client-held image, which goes through the same byte-level type check and 10 MB limit as an upload. The server does not trust that the image was generated by us, and it does not need to: the user pays one coin either way.
*   **Cost**: Each refinement is one Replicate call at the same quality and price as a first generation. The one-running-generation rule also limits how fast one user can spend.
*   **Request size**: A generated PNG of about 1024 px is usually 1-3 MB, under the route's 10 MB limit. Vercel's request body limit (4.5 MB) is the tighter limit. Check it against the largest output during manual testing (Verification step 9).
*   **Rollout and rollback**: Deploy the migration first. It only adds a nullable column, a new function and a new check, and the old route keeps working: it never settles, so after the migration a user waits up to 120 s between successful generations until the new route is deployed. Deploy the migration and the route together to avoid that window. Rollback: revert the app. The `settled_at` check can be removed by re-running the previous version of `spend_generation_credit`, which is in `20261012010000_generation_credit_receipts.sql`.

### Future Improvements

*   **IndexedDB storage**: Store images as Blobs in IndexedDB to remove the localStorage limit.
*   **Lineage**: Record which design each refinement came from, to show chains in the gallery or offer undo.
*   **Refinement outcome analytics**: Add complete and failed events for refinements if the click count alone is not enough.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Work follows the project workflow: load the `test-driven-development` skill, write a failing test before each change under `src/`, and delete the new unit test files before committing. Existing test files that are changed (`route.test.ts`, `imageGenerationHelpers.test.ts`, acceptance specs) stay. Stages S1 to S5 can be merged one at a time.

### Target Files to Create/Modify

#### S1: Server and database

##### 1. `supabase/migrations/20261210000000_generation_in_progress_guard.sql` (Create)

*   **Type / Scope**: Postgres migration.
*   **Proposed Changes**:
    *   `ALTER TABLE generation_credit_debits ADD COLUMN settled_at TIMESTAMPTZ;`
    *   `CREATE INDEX` on `generation_credit_debits (user_id, created_at DESC)` so the in-progress check and the existing rate-limit count stay cheap.
    *   `CREATE OR REPLACE FUNCTION spend_generation_credit(p_user_id UUID)`: the current body, plus one check placed after the `profiles ... FOR UPDATE` lock and the rate-limit check, and before the balance check:
        ```text
        IF EXISTS (debit WHERE user_id = p_user_id AND settled_at IS NULL
                   AND refunded_at IS NULL AND created_at > now() - interval '120 seconds')
        THEN RAISE EXCEPTION 'Generation already in progress' USING ERRCODE = 'PT409';
        ```
        Because it runs before the balance check, a second request gets 409 even when the user has no coins left.
    *   `CREATE FUNCTION settle_generation_credit(p_debit_id UUID) RETURNS BOOLEAN`: service-role check as in the other functions; `UPDATE ... SET settled_at = now() WHERE id = p_debit_id AND settled_at IS NULL AND refunded_at IS NULL`; return whether a row changed.
    *   `REVOKE ... FROM PUBLIC, anon, authenticated; GRANT EXECUTE ... TO service_role` for the new function.
*   **Why**: The database has no record of a successful generation, so it cannot tell "running" from "done". The profile row lock already serialises spends per user, which makes the check free of races.

##### 2. `src/app/api/generate-image/route.ts` (Modify)

*   **Type / Scope**: Next.js API route.
*   **Proposed Changes**:
    *   Read `mode` from the form data. Missing means `"initial"`. Anything other than `"initial"` or `"refine"` returns 400 `{ error: "Invalid mode" }`. `mode === "refine"` without an image returns 400 `{ error: "A design to refine is required" }`. Both checks run before the coin is spent.
    *   Map `rpcError.code === "PT409"` to 409 `{ error: "GENERATION_IN_PROGRESS" }`, next to the existing `PT429` mapping.
    *   Choose the service call: `refine` calls `OpenAIImageService.refineDesign(...)`, otherwise keep the current `generateImage` / `generateFromPrompt` branch.
    *   After a successful generation, call a new `settleCoin(debitId)` helper (same shape as `refundCoin`: calls `settle_generation_credit`, and on error calls `captureError` with `action: "settleCoin"` and logs, but never throws). Then return the response as today.
*   **Why**: One route serves both kinds of request; `mode` only chooses the template.

##### 3. `src/app/api/generate-image/route.test.ts` (Modify, existing test)

*   **Type / Scope**: Vitest unit test.
*   **Proposed Changes**: Add cases: `mode=refine` calls `refineDesign`; an invalid `mode` returns 400 without calling `spend_generation_credit`; `refine` without an image returns 400; `PT409` returns 409 `GENERATION_IN_PROGRESS`; success calls `settle_generation_credit` with the debit id; a failed settle still returns 200; a failure calls refund and not settle.

##### 4. `src/shared/services/openaiImageService.ts` (Modify)

*   **Type / Scope**: Server service.
*   **Proposed Changes**: Add `static async refineDesign(imageBuffer, mimeType, prompt, preservation = 50, removeBackground = true)`. It calls `acceptanceImageMock(prompt)` first like the others. Then it builds the refinement prompt and calls `generateDesignOnReplicate(enhancedPrompt, removeBackground, { bytes, mimeType })`. Template outline:
    ```text
    The provided image is an existing finished design. Iterate on it according to
    this request: "<prompt>". Apply only the requested change.
    Preservation Level (<n>/100): <getPreservationInstruction(n)>
    <refine background instruction>
    ```
    Refine background instruction: when `removeBackground` is true, reuse `getBackgroundInstruction(true)`. When false: "Keep the image's existing background, or its transparency if it has none. Do not add a new background unless the request asks for one." The template leaves out the "merchandise design", "bold, high-contrast colors" and "Center the subject" lines.
*   **Why**: Repeating the photo-to-design instructions on a finished design compounds over rounds.

#### S2: Shared client plumbing

##### 5. `src/shared/mappers/services/imageGenerationServiceMapper.ts` (Modify)

*   **Proposed Changes**: Add `mode?: GenerationModeT` to `ImageGenerationRequestPayload` (type `"initial" | "refine"`, declared in this file and exported). `mapFormDataToRequest` appends `mode` when set.

##### 6. `src/shared/queries/imageGenerationQueries.ts` (Modify)

*   **Proposed Changes**: `useImageGeneration(options?: { successMessage?: string })`. `onSuccess` calls `handleSuccess(options.successMessage)` only when one is given, so the hard-coded English toast goes away for every caller. `useStampImageGeneration` passes its translated message; `useStampRefine` passes a translated "Design refined".

##### 7. `src/shared/constants/errorMessages.ts` (Modify)

*   **Proposed Changes**: Add `"GENERATION_IN_PROGRESS"` to the 4xx error-code list next to `"INSUFFICIENT_COINS"`, so the API client turns it into a translated message.

##### 8. `src/shared/types/analytics.ts` (Modify)

*   **Proposed Changes**: Add `"stamp_refine_submit"` to `AnalyticsEventNameT` in the Stamp flow group.

##### 9. `src/features/analytics/lib/mappers/stampFlowMappers.ts` (Modify)

*   **Proposed Changes**: Add `RefineSubmitParams { promptLength: number; preservation: number; removeBackground: boolean }` and `mapRefineSubmitEvent(params)` returning `{ step: "results", prompt_length, preservation, remove_background }`.

##### 10. `src/i18n/messages/en.json`, `nl.json`, `pt.json` (Modify)

*   **Proposed Changes**:
    *   Error code `GENERATION_IN_PROGRESS`: "A design is already being generated. Wait for it to finish, then try again."
    *   `stamp.results.reSynthesize`: "Repeat" becomes "Start over from my photo".
    *   New `stamp.results.refine` group: `trigger` ("Refine this design"), `promptLabel`, `promptPlaceholder` ("Describe what to change"), `submit` ("Refine my design"), `coinsLeft` ("{count} coins left"), `refining` ("Refining your design…"), `success` ("Design refined"), `error` (fallback message), `noCoins` (reuse the existing no-coins copy key if it is in `stamp.synthesis`; otherwise add it here).
    *   Same keys translated in `nl.json` and `pt.json`.

#### S3: Stamp logic

##### 11. `src/features/stamp/lib/constants/imageGeneration.ts` (Modify)

*   **Proposed Changes**: `IMAGE_GENERATION_TIMEOUT_MS` from `90_000` to `110_000`, with a comment that it must stay above the route's 100 s deadline and under its 120 s `maxDuration`.

##### 12. `src/features/stamp/lib/types/stampFlowTypes.ts` (Modify)

*   **Proposed Changes**: Add `isUploadedOriginal?: boolean` to `GeneratedResultType`. It is optional, so stored entries without it still load.

##### 13. `src/features/stamp/lib/hooks/useSkipGeneration.ts` (Modify)

*   **Proposed Changes**: The placeholder result gets `isUploadedOriginal: true`. The cached-images path is unchanged.

##### 14. `src/features/stamp/lib/helpers/runStampGeneration.ts` (Create)

*   **Type / Scope**: Plain async function (no hooks).
*   **Proposed Changes**:
    ```text
    runStampGeneration({ mutateAsync, referenceImageUrl, prompt, preservation,
                         removeBackground, mode, timeoutMessage }): Promise<IImageGenerationResult>
      file = await resolveReferenceImageFile(referenceImageUrl)
      return withTimeout(mutateAsync({ image: file ?? undefined, prompt,
                         selectedStyle: DEFAULT_SYNTHESIS_STYLE, preservation,
                         removeBackground, mode }),
                         IMAGE_GENERATION_TIMEOUT_MS, new ImageGenerationTimeoutError(timeoutMessage))
    ```
    Recording the result is a second small function in the same file: `recordGeneratedResult(result, { addGeneratedResult, setSelectedImageUrl, setEnhancedPrompt })`, which updates the store and calls `addStoredImage`.
*   **Why**: Both hooks share the request and the recording. Neither navigates.

##### 15. `src/features/stamp/lib/hooks/useStampImageGeneration.ts` (Modify)

*   **Proposed Changes**: Replace the inline file resolution, mutation call, timeout and recording with `runStampGeneration` (`mode: "initial"`, `referenceImageUrl: uploadedImageUrl`) and `recordGeneratedResult`. Navigation, progress simulation, store `isGenerating`, analytics and error logging stay as they are. Handle a 409 the same way as other failures (back to step 2, error toast).

##### 16. `src/features/stamp/lib/hooks/useStampRefine.ts` (Create)

*   **Type / Scope**: Client hook.
*   **Proposed Changes**:
    ```text
    useStampRefine() → { refine(input), isRefining, error, reset }
      mutation = useImageGeneration({ successMessage: t("success") })
      lockRef = useRef(false)
      refine({ sourceImageUrl, prompt, preservation, removeBackground }):
        if lockRef.current or !prompt.trim(): return
        lockRef.current = true
        AnalyticsService.track("stamp_refine_submit", mapRefineSubmitEvent(...))
        try: result = await runStampGeneration({ ..., referenceImageUrl: sourceImageUrl, mode: "refine" })
             recordGeneratedResult(result, store setters)
        catch: logStampError({ scope: "useStampRefine", event: "refine_failed" | "refine_timeout" })
        finally: invalidate coinsKeys.all; lockRef.current = false
      isRefining = mutation.isPending
    ```
    No navigation, and no writes to the store's `isGenerating` or `generationProgress`. The timeout error is kept in local state so the panel can show it, because it is raised outside the mutation.

##### 17. `src/features/stamp/lib/services/generatedImagesStorage.ts` (Modify)

*   **Proposed Changes**: In `addStoredImage`, build `[newEntry, ...current].slice(0, MAX_ITEMS)`, then loop: try `saveEntries(entries)`; on a quota error (`DOMException` named `QuotaExceededError`, or code 22 / 1014), remove the last (oldest) entry and retry while more than one entry is left. If the write with only the new entry still fails, log `add_stored_image_failed` as today. Other errors are logged without retrying.

#### S4: Shared controls

##### 18. `src/features/stamp/ui/components/PromptInput.tsx` (Move from `ui/sections/SynthesisSection/PromptInput.tsx`)

*   **Proposed Changes**: Move with `git mv`. Replace the fixed `"prompt-input"` id with a required `id` prop. Update the import and pass `id="prompt-input"` in `SynthesisIntro.tsx`.

##### 19. `src/features/stamp/ui/components/PreservationSlider.tsx` (Move from `ui/sections/SynthesisSection/PreservationSlider.tsx`)

*   **Proposed Changes**: Move with `git mv`. Replace the fixed `"preservation"` id with a required `id` prop. Update the import and pass `id="preservation"` in `SynthesisForm.tsx`.

##### 20. `src/features/stamp/ui/components/RemoveBackgroundField.tsx` (Create)

*   **Proposed Changes**: The checkbox, label and tooltip row now inline in `SynthesisForm.tsx:101-124`, as a component with props `{ id, checked, onCheckedChange, disabled? }`.

##### 21. `src/features/stamp/ui/sections/SynthesisSection/SynthesisForm.tsx` and `SynthesisIntro.tsx` (Modify)

*   **Proposed Changes**: New import paths; `SynthesisForm` renders `RemoveBackgroundField id="removeBackground"`. No behaviour change.

#### S5: Step 4 UI

##### 22. `src/features/stamp/ui/sections/ResultsSection/RefinePanel.tsx` (Create)

*   **Proposed Changes**: Built on the stamp `Disclosure` (label from `refine.trigger`, collapsed by default, controlled `open` so it can scroll itself into view with `scrollIntoView({ block: "nearest" })` when opened on mobile). Inside: `PromptInput id="refine-prompt"` (500-character limit and counter as on step 2), `PreservationSlider id="refine-preservation"` starting at 50, `RemoveBackgroundField id="refine-remove-background"` starting on, `RefineErrorMessage`, and `RefineSubmitButton`. Local state for prompt, preservation and removeBackground. Every field is disabled while `isRefining`. After success the prompt is cleared and the panel closes; after failure the panel stays open with the prompt kept. Props: `{ sourceImageUrl, isRefining, error, onRefine }`.

##### 23. `src/features/stamp/ui/sections/ResultsSection/RefineSubmitButton.tsx` (Create)

*   **Proposed Changes**: Primary button with `refine.submit` ("Refine my design"), or `refine.refining` while pending. The `coinsLeft` text sits under it, read from `useUserCoins`. Disabled when pending, when the prompt is empty, or when `getCoinsOverlayState` says the user cannot generate. With no coins, the `noCoins` text is shown under the button.

##### 24. `src/features/stamp/ui/sections/ResultsSection/RefineErrorMessage.tsx` (Create)

*   **Proposed Changes**: Renders the refine error inside the panel with `role="alert"`. The message is the translated API error (including `GENERATION_IN_PROGRESS`), the timeout message, or the `refine.error` fallback.

##### 25. `src/features/stamp/ui/sections/ResultsSection/ResultsSection.tsx` (Modify)

*   **Proposed Changes**: Call `useStampRefine()`. Find the selected result in `generatedResults`. Render `RefinePanel` between `ResultsImage` and `ResultsGallery` only when `isRegisteredUser(user)` and the selected result is not `isUploadedOriginal`. Pass `isRefining` to `ResultsImage`, `ResultsGallery` (`disabled`) and `ResultsActions` (`disabled`). `onRefine` calls `refine({ sourceImageUrl: selectedImageUrl, ... })`.

##### 26. `src/features/stamp/ui/sections/ResultsSection/ResultsImage.tsx` (Modify)

*   **Proposed Changes**: New `isRefining` prop. While true, show a translucent overlay with a spinner and a visually hidden `role="status"` message (`refine.refining`) over the image.

##### 27. `src/features/stamp/ui/sections/ResultsSection/ResultsGallery.tsx` (Modify)

*   **Proposed Changes**: New `disabled` prop passed to each thumbnail button. Replace the `index + imageUrl.slice(-20)` key with a key from the result's position counted from the oldest result, so existing thumbnails keep their keys when a new result is added first.

##### 28. `src/features/stamp/ui/sections/ResultsSection/ResultsActions.tsx` (Modify)

*   **Proposed Changes**: New `disabled` prop. Both desktop buttons are disabled while it is true. The mobile registration passes `disabled` for both actions and `loading: disabled` for the primary one.

#### Acceptance tests and docs

##### 29. `tests/acceptance/specs/stamp.spec.mjs` (Modify)

*   **Proposed Changes**:
    *   `GEN-10`: with the new check, the second of two concurrent requests gets 409, not 402. Change the expectation to `[200, 409]` and rename it to "one running generation per user rejects the second request".
    *   `RES-03`: the button name changes from `/^repeat$/i` to `/start over from my photo/i`.
    *   New `GEN-15`: submit a refinement on Results while an `[acceptance:slow]` generation runs. Expect 409, an inline message, and no extra charge.
    *   New `GEN-16`: verify that refinement sends the generated design, not the upload. The user stays on Results, the newest result is selected at the front of the gallery, and the balance drops by one.
    *   New `GEN-17`: fail a refinement and verify the inline refund message, retained result and prompt, and restored balance.

##### 29b. `src/shared/services/acceptanceImageMock.ts` (Modify)

*   **Proposed Changes**: Add a `[acceptance:slow]` prompt marker that waits 5 s before returning the fixture. The existing `[acceptance:timeout]` waits 95 s, which is too slow for GEN-15. Only active under `STAMP_ACCEPTANCE_TESTS=1`, like the other markers.

##### 30. `tests/acceptance/README.md` (Modify)

*   **Proposed Changes**: Update the list of covered checks: GEN-10's new meaning and GEN-15 through GEN-17.

##### 31. `docs/designs/iterative-design-refinement.md` (Modify)

*   **Proposed Changes**: Replaced by this design once it is finalised, so the RFC and the design are one file.

##### 32. New unit test files written during TDD (Create, then delete before commit)

*   `src/features/stamp/lib/hooks/__tests__/useStampRefine.test.ts`: no navigation; the pinned source image is sent with `mode: "refine"`; the click event is tracked; a double submit sends one request; coins are invalidated after success and after failure.
*   `src/features/stamp/lib/helpers/__tests__/runStampGeneration.test.ts`: the request payload, the timeout and the recording.
*   `src/features/stamp/lib/services/__tests__/generatedImagesStorage.test.ts`: evicts the oldest entries on a quota error until the new one fits; logs when the new entry alone does not fit.
*   `src/features/stamp/ui/sections/ResultsSection/__tests__/RefinePanel.test.tsx`: hidden for guests and stand-ins; disabled while refining; prompt kept on error; unique ids next to step 2.
*   `src/shared/services/__tests__/openaiImageService.test.ts`: the refine template leaves out the merchandise lines and keeps the preservation instruction.

### Verification Plan

*   **Build**: `npm run build`.
*   **Unit tests**: `npm test` (including the updated `route.test.ts`), then delete the new unit test files listed in item 32 before committing.
*   **Static analysis**: `npm run lint`, `npm run knip`, `npm run fallow`, plus a check against `.claude/rules/`.
*   **Database**: apply the migration to the test Supabase project. Then run `spend_generation_credit` twice in a row for one user: the second call raises `PT409`. After `settle_generation_credit`, a third call succeeds. A debit older than 120 s does not block.
*   **Acceptance**: `tests/acceptance` stamp specs, including the updated GEN-10 and RES-03 and the new GEN-15 through GEN-17.
*   **Frontend review**: `/review-frontend changes` before opening the PR.
*   **Manual checks by the author**:
    1. Refine once: stays on step 4, new design selected and first in the gallery, balance drops by one, "Design refined" toast.
    2. Refine an older gallery design: the older one is the reference.
    3. Force a failure (offline or the mock's failure prompt): inline error, prompt kept, coin refunded.
    4. With 0 coins: submit disabled with the no-coins text.
    5. Double-click submit: one coin charged.
    6. While refining: "Use this design", "Start over from my photo", thumbnails and panel fields are disabled.
    7. Start a generation in one tab and a refinement in another: the second shows "already being generated" and is not charged.
    8. Refine 10+ times, reload: the newest designs are still there.
    9. Refine the largest design you can produce: no 413 or body-size error.
    10. Refine the same design 3-5 times: compare colours, cropping and background with the first result.
    11. Refine a transparent design with remove-background off: no invented background.
    12. As a guest, and on a skipped-upload stand-in: no refine trigger.
    13. Mobile viewport: panel opens inline and scrolls into view, submit is not hidden by the footer or the keyboard.
    14. "Start over from my photo" returns to step 2 with the original photo; step 2 generation still works as before.

--------------------------------------------------------------------------------

*Drafted with EGM*
