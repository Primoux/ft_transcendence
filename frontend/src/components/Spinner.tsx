type SpinnerProps = {
  /** "lg" when a whole page is waiting, "md" (default) inside a piece of UI, "sm" inline. */
  size?: 'sm' | 'md' | 'lg';
};

// full class names so Tailwind finds them; "md" is daisyUI's default size, no class needed
const sizeClass = { sm: 'loading-sm', md: '', lg: 'loading-lg' };

function Spinner({ size = 'md' }: SpinnerProps) {
  return <span className={`loading loading-spinner ${sizeClass[size]}`} />;
}

export default Spinner;
