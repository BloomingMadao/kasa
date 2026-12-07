import { fn } from "storybook/test"
import type * as actions from "../actions"

// ============================================================================
//  STORYBOOK: replaces app/lib/actions.ts in the stories (sb.mock in .storybook/preview.tsx
//  uses the file of the same name in the __mocks__ folder next to it).
//  The real Server Actions run on the server (cookies of the session, backend): impossible
//  in Storybook, and their code can't even be loaded in a browser.
//  Each one is a fake function (fn) that answers "nothing to show", and that a story can
//  change with mocked(): e.g. mocked(loginAction).mockResolvedValue({ message: … }).
//  Its calls are shown in the Actions panel.
// ============================================================================

export type { AuthFormState, PropertyFormState, PropertyFormValues, RatingFormState } from "../actions"

export const loginAction = fn<typeof actions.loginAction>(async () => undefined).mockName("loginAction")
export const registerAction = fn<typeof actions.registerAction>(async () => undefined).mockName("registerAction")
export const logout = fn<typeof actions.logout>(async () => {}).mockName("logout")
export const createPropertyAction = fn<typeof actions.createPropertyAction>(async () => undefined).mockName("createPropertyAction")
export const addRatingAction = fn<typeof actions.addRatingAction>(async () => undefined).mockName("addRatingAction")
export const toggleFavoriteAction = fn<typeof actions.toggleFavoriteAction>(async () => ({})).mockName("toggleFavoriteAction")
