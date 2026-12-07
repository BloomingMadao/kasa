"use client"

import Form from "next/form"
import Link from "next/link"
import { useActionState, useState } from "react"
import { loginAction, registerAction, type AuthFormState } from "@/app/lib/actions"
import Alert from "@/app/components/Alert/Alert"
import Button from "@/app/components/Button/Button"
import Input from "@/app/components/Input/Input"
import Spinner from "@/app/components/Spinner/Spinner"

type AuthFormProps = {
    /** true: log in form (page /login). false (default): sign up form (page /signin) */
    isLogin?: boolean
}

/**
 * Log in / sign up form (mockups of /login and /signin): the fields, an Alert with the
 * errors of the API, and the link to the other page. Sent to the Server Action loginAction
 * or registerAction (useActionState): after an error, the fields keep what was typed.
 */
export default function AuthForm({ isLogin = false }: AuthFormProps) {
    // useActionState connects the form to the Server Action:
    // - state      : what the action returned (undefined at first, then the error if any)
    // - formAction : the function to pass to the form
    // - isPending  : true while the action is running (to disable the button)
    // 3rd argument (permalink): the page of the form. React writes it in the HTML (action="/login"):
    // it's where the form is sent if it's submitted before the JavaScript has loaded.
    const [state, formAction, isPending] = useActionState(
        isLogin ? loginAction : registerAction,
        undefined,
        isLogin ? "/login" : "/signin"
    )

    // The error the user closed with the cross (same idea as Abricot).
    // Each sending of the form returns a NEW state object: a new error is a different object
    // from the closed one, so it shows up again.
    const [closedState, setClosedState] = useState<AuthFormState>(undefined)

    // Sign-up: noValidate, the browser doesn't stop the form with its own bubbles (invalid email,
    // empty field, box unchecked): registerAction checks every field, and its errors are listed
    // in the Alert, in French, like the other errors. "required" stays: screen readers still
    // announce the fields as mandatory.
    // Log in: the browser checks the 2 fields (required, email) before sending.
    return (
        // Mobile mockups (max-lg: under 1024 px): 22 px between the fields
        <Form
            action={formAction}
            noValidate={!isLogin}
            className="flex w-full max-w-[360px] flex-col items-center gap-5 max-lg:gap-[22px]"
        >
            {/* Error message returned by the API or by the Server Action,
                until the user closes it with the cross */}
            {state && state !== closedState && (
                <Alert
                    message={state.message}
                    errors={state.errors}
                    onClose={() => setClosedState(state)}
                />
            )}

            {/* Sign-up: "Nom" and "Prénom" in 2 fields, like the mockup.
                The backend only has a "name" field: registerAction joins them ("Prénom Nom").
                name="lastname": this is what registerAction reads with formData.get("lastname") */}
            {!isLogin && (
                <>
                    <Input
                        label="Nom"
                        name="lastname"
                        autoComplete="family-name"
                        required
                        defaultValue={state?.values.lastname}
                    />
                    <Input
                        label="Prénom"
                        name="firstname"
                        autoComplete="given-name"
                        required
                        defaultValue={state?.values.firstname}
                    />
                </>
            )}
            <Input
                label="Adresse email"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={state?.values.email}
            />
            <Input
                label="Mot de passe"
                name="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
            />

            {/* Sign-up: the terms of use must be accepted (registerAction checks it: error in the
                Alert while the box is unchecked).
                defaultChecked: the box stays checked when the server sends back an error.
                self-start: on the left like in the mockup (the form centers its children).
                <span>: the label is a flex row, so the text and its link must stay in ONE element,
                otherwise the 10 px gap of the row would also go between "les" and the link.
                The link: same grey as the text, underlined (mockup). No terms page yet: href="#" */}
            {!isLogin && (
                <Input
                    variant="checkbox"
                    name="terms"
                    required
                    defaultChecked={state?.values.terms === "on"}
                    className="self-start"
                    label={
                        <span>
                            J’accepte les{" "}
                            <Link href="#" className="text-inherit underline underline-offset-[3px]">
                                conditions générales d’utilisation
                            </Link>
                        </span>
                    }
                />
            )}

            {/* Mobile mockups: 230 px wide, 38 px under the last field (22 px gap + 16 px).
                While the form is being sent (isPending): grey disabled button (no second click),
                the Spinner turns before the text, 10 px apart (gap of .button) */}
            <Button
                type="submit"
                variant={isPending ? "disabled" : "enable"}
                className="max-lg:mt-4 max-lg:w-[230px]"
            >
                {isPending && <Spinner />}
                {isLogin
                    ? (isPending ? "Connexion" : "Se connecter")
                    : (isPending ? "Inscription" : "S’inscrire")}
            </Button>
        </Form>
    )
}
