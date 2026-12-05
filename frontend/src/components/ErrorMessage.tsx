type ErrorMessageProps = {
  message: string | null;
  /** "sm" for small inline load errors; by default it inherits the surrounding size. */
  size?: 'sm';
};

/** The app's red error text, for form errors and failed loads alike. Renders nothing without a message. */
function ErrorMessage({ message, size }: ErrorMessageProps) {
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className={`text-error ${size === 'sm' ? 'text-sm' : ''}`}>
      {message}
    </p>
  );
}

export default ErrorMessage;
