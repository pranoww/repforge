import AuthForm from "../auth-form";
import { signIn } from "../actions";

export const metadata = {
  title: "Sign in",
  description: "Sign in to RepForge to log gym sets, follow your workout split, and review your progress.",
};

export default function SignInPage() {
  return <AuthForm mode="sign-in" action={signIn} />;
}
