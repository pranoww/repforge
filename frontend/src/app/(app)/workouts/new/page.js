import { redirect } from 'next/navigation';

// The start screen is gone: Home starts and continues workouts directly.
export default function NewWorkoutPage() {
  redirect('/dashboard');
}
