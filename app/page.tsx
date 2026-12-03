import FirebaseErrorBoundary from '@/components/FirebaseErrorBoundary';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import SupplementReminderApp from '@/components/SupplementReminderApp';

export default function HomePage() {
  return (
    <FirebaseErrorBoundary>
      <FirebaseProvider>
        <SupplementReminderApp />
      </FirebaseProvider>
    </FirebaseErrorBoundary>
  );
}
