import { Link } from 'react-router'
import { LegalPage, CONTACT_EMAIL, APP_NAME } from '../components/legal/LegalPage'

function TermsPage() {
    return (
        <LegalPage title="Terms of Service" lastUpdated="30 November 2026">
            <p>
                These terms are the rules for using {APP_NAME}. By creating an account, you accept them.
                How we handle your personal data is explained in our <Link to="/privacy">Privacy Policy</Link>.
            </p>

            <h2>The service</h2>
            <p>
                {APP_NAME} is a free daily guessing game about Magic: The Gathering cards, made as a
                student project at 42. It's provided as is: we do our best to keep it running, but we
                can't guarantee it will always be available or free of bugs, and we may change or stop
                it at any time.
            </p>

            <h2>Your account</h2>
            <ul>
                <li>You must be at least 15 years old, or have the permission of a parent or guardian.</li>
                <li>One account per person. Keep your password to yourself: you're responsible for what happens on your account.</li>
                <li>Use a real email address that you can access: we use it to confirm your account and important actions.</li>
            </ul>

            <h2>Behaviour</h2>
            <p>Don't:</p>
            <ul>
                <li>choose a username or avatar that is offensive, hateful, sexual, or impersonates someone;</li>
                <li>harass other players;</li>
                <li>cheat, automate the game, or try to break, overload or get unauthorised access to the site.</li>
            </ul>
            <p>
                Our staff can reset a username, remove an avatar, or delete an account that breaks these
                rules. When we reset your username, we tell you by email.
            </p>

            <h2>Leaving</h2>
            <p>
                You can delete your account at any time from your profile settings. It's immediate and
                permanent: all your data is erased.
            </p>

            <h2>Intellectual property</h2>
            <p>
                {APP_NAME} is unofficial Fan Content permitted under the Wizards of the Coast Fan Content
                Policy. It is not approved or endorsed by Wizards. Portions of the materials used are
                property of Wizards of the Coast. ©Wizards of the Coast LLC.
            </p>
            <p>
                Card data and images are provided by <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>.
            </p>

            <h2>Changes to these terms</h2>
            <p>
                We may update these terms. We'll change the date at the top of this page, and tell you
                about important changes by email or on the site. If you keep using {APP_NAME} after a
                change, you accept the new terms.
            </p>

            <h2>Law and contact</h2>
            <p>
                These terms are governed by French law. For any question, write
                to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </p>
        </LegalPage>
    )
}

export default TermsPage
