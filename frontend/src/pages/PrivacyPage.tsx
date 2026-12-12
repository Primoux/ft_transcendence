import { Link } from 'react-router';
import { LegalPage, CONTACT_EMAIL, APP_NAME } from '../components/legal/LegalPage';

// Keep this page in sync with the code: every number below (retention, cookies, data list)
// comes from the backend. A new user-linked table or a new subprocessor means a new line here.
function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" lastUpdated="30 November 2026">
      <p>
        This page explains what personal data {APP_NAME} collects, why, how long we keep it, and how
        you can control it. We collect only what the game needs to work.
      </p>

      <h2>Who we are</h2>
      <p>
        {APP_NAME} is a student project made at 42 by its team of developers, who are responsible
        for your data (the "controller" under the GDPR). For any question or request about your
        data, write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
      <p>
        The site and its database run on a server operated by a member of the team: no hosting
        company has access to your data.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account:</strong> your username, email address, password (stored only as a one-way
          hash: we can't read it), avatar if you upload one, and your account's creation date.
        </li>
        <li>
          <strong>Discord login:</strong> if you log in with Discord, your Discord account
          identifier. Nothing else from your Discord account is stored.
        </li>
        <li>
          <strong>Settings:</strong> whether your profile is private, whether two-factor
          authentication is on, and your role on the site.
        </li>
        <li>
          <strong>Games:</strong> the games you played, their result, and each guess you made.
        </li>
        <li>
          <strong>Social:</strong> your friend requests and friendships, and the achievements you
          unlocked.
        </li>
        <li>
          <strong>Login sessions:</strong> when each session started, was last used, and expires. We
          don't store your IP address or your browser's details with them.
        </li>
        <li>
          <strong>Security logs:</strong> when a request is blocked by our firewall or ends in an
          error (a failed login, for example), we record your IP address, the date, the address
          requested and the reason. If the request was blocked, the log also keeps the piece of it
          that triggered the block. We don't log normal visits, and these logs don't contain your
          cookies or the rest of your requests.
        </li>
        <li>
          <strong>Verification codes:</strong> the codes we email you, stored only as a hash, and
          deleted once used or soon after they expire.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>
          <strong>To run your account and the game</strong>: logging you in, saving your games,
          showing your profile, friends and achievements. Legal basis: the performance of the
          contract you accept when you create an account (our{' '}
          <Link to="/terms">Terms of Service</Link>).
        </li>
        <li>
          <strong>To keep your account secure</strong>: confirming your email address, login
          sessions, two-factor authentication, confirmation codes for sensitive actions, and
          security logs to detect attacks. Legal basis: our legitimate interest in protecting
          accounts.
        </li>
        <li>
          <strong>To email you</strong>: verification codes and confirmations of important actions
          (data export, account deletion, a username reset by our staff). We never send advertising.
        </li>
      </ul>
      <p>We don't sell your data, use it for advertising, or build profiles of you.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>
          <strong>Other players</strong> see your username, avatar, online status and game
          statistics. If you make your profile private, your statistics are hidden from everyone but
          you and your friends.
        </li>
        <li>
          <strong>Our staff</strong> (moderators and administrators) can see the list of accounts
          and can reset a username, remove an avatar or delete an account that breaks the{' '}
          <Link to="/terms">Terms of Service</Link>.
        </li>
        <li>
          <strong>Brevo</strong> (Sendinblue SAS, France) sends our emails. It receives your email
          address and the content of the email, on servers in the European Union.
        </li>
        <li>
          <strong>Discord</strong>, only if you choose to log in with it. Discord's own privacy
          policy applies to what happens on its side.
        </li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          <strong>Your account and everything linked to it:</strong> until you delete your account.
          Deletion is immediate and erases all of it, including your avatar file.
        </li>
        <li>
          <strong>Unverified accounts:</strong> deleted automatically 24 hours after registration if
          the email address was never confirmed.
        </li>
        <li>
          <strong>Login sessions:</strong> end after 7 days without activity, and after 30 days at
          most. Expired sessions are deleted within minutes.
        </li>
        <li>
          <strong>Verification codes:</strong> valid for 5 minutes, deleted as soon as they're used,
          or within 24 hours after expiring.
        </li>
        <li>
          <strong>Security logs:</strong> kept in a log of limited size; the oldest entries are
          overwritten automatically as new ones arrive, and the whole log is erased whenever the
          server is updated.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>We use only two cookies, both strictly necessary for the site to work:</p>
      <ul>
        <li>
          <code>__Host-session</code>: keeps you logged in.
        </li>
        <li>
          <code>__Host-login</code>: remembers that you're halfway through a two-factor login, for 5
          minutes.
        </li>
      </ul>
      <p>
        There are no advertising, analytics or tracking cookies. Strictly necessary cookies don't
        require your consent under French law, which is why there's no cookie banner.
      </p>

      <h2>How we protect it</h2>
      <p>
        Connections are encrypted (HTTPS). Passwords, session tokens and verification codes are
        stored only as hashes. Downloading your data or deleting your account requires a code sent
        to your email address.
      </p>

      <h2>Your rights</h2>
      <p>Under the GDPR, you can:</p>
      <ul>
        <li>
          <strong>Access and take your data</strong> (rights of access and portability): use{' '}
          <em>Download my data</em> in your profile settings to get everything we hold, as a JSON
          file.
        </li>
        <li>
          <strong>Correct it</strong> (rectification): change your username, email, password and
          avatar in your profile settings.
        </li>
        <li>
          <strong>Erase it</strong> (erasure): use <em>Delete my account</em> in your profile
          settings.
        </li>
        <li>
          <strong>Object to or restrict</strong> how we use it, or ask anything else: write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We answer within one month.
        </li>
        <li>
          <strong>Complain</strong> to the French data protection authority, the CNIL (
          <a href="https://www.cnil.fr" target="_blank" rel="noreferrer">
            cnil.fr
          </a>
          ), if you think we don't respect your rights.
        </li>
      </ul>

      <h2>Changes to this policy</h2>
      <p>
        If we change how we use your data, we'll update this page and its date. For an important
        change, we'll tell you by email or on the site.
      </p>
    </LegalPage>
  );
}

export default PrivacyPage;
