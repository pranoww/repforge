import AuthForm from "../auth-form";
import { signUp } from "../actions";

export const metadata = {
  title: "Create account",
  description: "Create a free RepForge account to track workouts, body weight, and personal records.",
};

export default function SignUpPage() {
  return <AuthForm mode="sign-up" action={signUp} />;
}
