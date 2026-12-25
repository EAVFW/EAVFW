/** For when the server says no without saying why, or does not answer. */
export interface FailureTexts {
  signedOut: string;
  noAccess: string;
  notFound: string;
  /** It was asked for something it does not accept. */
  refused: string;
  /** It broke down, or gave an answer that makes no sense. */
  broken: string;
  noAnswer: string;
  /** A new record was saved, and nothing says which one it is. */
  noId: string;
  /** An error without words of its own. */
  unknown: string;
}

export const englishFailures: FailureTexts = {
  signedOut: 'You are no longer signed in. Sign in and try again.',
  noAccess: 'You do not have access to do this.',
  notFound: 'It is not there any more, or you do not have access to it.',
  refused: 'The server did not accept this.',
  broken: 'The server could not do this. Try again later.',
  noAnswer: 'The server does not answer. Check your connection and try again.',
  noId: 'The server did not confirm the save. Look in the list before you try again.',
  unknown: 'The server did not say what is wrong.',
};

export const danishFailures: FailureTexts = {
  signedOut: 'Du er ikke længere logget ind. Log ind, og prøv igen.',
  noAccess: 'Du har ikke adgang til at gøre dette.',
  notFound: 'Den findes ikke længere, eller du har ikke adgang til den.',
  refused: 'Serveren accepterede ikke dette.',
  broken: 'Serveren kunne ikke gøre dette. Prøv igen senere.',
  noAnswer: 'Serveren svarer ikke. Kontrollér din forbindelse, og prøv igen.',
  noId: 'Serveren bekræftede ikke, at posten blev gemt. Se efter i listen, før du prøver igen.',
  unknown: 'Serveren sagde ikke, hvad der er galt.',
};
