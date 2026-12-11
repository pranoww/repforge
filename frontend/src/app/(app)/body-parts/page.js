import { redirect } from 'next/navigation';

// Body parts are managed from the Exercises list (group header menus).
export default function BodyPartsPage() {
  redirect('/exercises');
}
