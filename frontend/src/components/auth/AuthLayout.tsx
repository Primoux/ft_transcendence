import type { ReactNode } from 'react';
import Panel from '../Panel';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import Card3D, { CARD_BACK_URL } from '../Card3D';
// import authImage from '../../assets/images.webp' #for now i use a place holder image

type AuthLayoutProps = {
  title: string;
  subtitle: ReactNode;
  // Leave it out when the children bring their own <form>s (forms can't be nested).
  onSubmit?: (e: React.SubmitEvent<HTMLFormElement>) => void;
  children: ReactNode;
};

// To remove after the card db
const cardFront =
  'https://cards.scryfall.io/normal/front/e/c/ec191a2f-12b1-438b-b2fe-f88fb82d9b87.jpg?1783905392';

function AuthLayout({ title, subtitle, onSubmit, children }: AuthLayoutProps) {
  return (
    <Panel className="w-full max-w-4xl grid md:grid-cols-[3fr_2fr] md:min-h-[43rem]">
      <div className="p-6 md:p-8 flex flex-col justify-center gap-4">
        <div>
          <Link to="/" className="btn btn-ghost btn-sm w-fit -ml-2 mb-2 gap-1">
            <ArrowLeft className="h-[1em]" />
            Back
          </Link>
          <h1 className="font-beleren-sc text-2xl font-bold">{title}</h1>
          <p className="font-matrix">{subtitle}</p>
        </div>
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {children}
          </form>
        ) : (
          <div className="flex flex-col gap-4">{children}</div>
        )}
      </div>
      <div className="hidden md:flex items-center justify-center p-6">
        <Card3D front={cardFront} back={CARD_BACK_URL} />
      </div>
    </Panel>
  );
}

export default AuthLayout;
