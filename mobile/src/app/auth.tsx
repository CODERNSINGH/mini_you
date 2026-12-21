import { Redirect } from 'expo-router';

/** Landing route for the miniu://auth deep link; the auth session already captured the token. */
export default function AuthRedirect() {
  return <Redirect href="/" />;
}
